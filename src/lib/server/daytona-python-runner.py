"""Run a BIO case in a separate restricted Linux process on a Daytona sandbox."""

import base64
import ctypes
import errno
import json
import os
from pathlib import Path
import resource
import socket
import subprocess
import sys
import tempfile
import termios
import time


OUTPUT_LIMIT = 64 * 1024
ERROR_LIMIT = 16 * 1024
STUDENT_ID = 65534
DENIED = 0x00050000 | errno.EPERM
ALLOW = 0x7FFF0000

# CPython and its native loader need standard file, memory and signal operations.
# Leave sockets, process creation, IPC and privileged kernel operations denied.
SYSCALLS = """
    access arch_prctl brk clock_getres clock_gettime close close_range dup dup2
    dup3 execve exit exit_group faccessat faccessat2 fcntl fstat futex getcwd
    getdents64 getegid geteuid getgid getpid getppid getrandom getrlimit getrusage
    gettid gettimeofday getuid lseek lstat madvise mmap mprotect mremap munmap
    newfstatat poll ppoll pread64 prlimit64 pselect6 read readlink
    readlinkat readv rseq rt_sigaction rt_sigprocmask rt_sigreturn sched_getaffinity
    select set_robust_list set_tid_address sigaltstack stat statx time umask uname
    write writev
""".split()


class ArgumentComparison(ctypes.Structure):
    _fields_ = [
        ("arg", ctypes.c_uint),
        ("op", ctypes.c_uint),
        ("mask", ctypes.c_uint64),
        ("value", ctypes.c_uint64),
    ]


def restrict_process(address_space_bytes):
    resource.setrlimit(resource.RLIMIT_CORE, (0, 0))
    resource.setrlimit(resource.RLIMIT_AS, (address_space_bytes,) * 2)
    resource.setrlimit(resource.RLIMIT_FSIZE, (OUTPUT_LIMIT + 1,) * 2)
    os.setgroups([])
    os.setgid(STUDENT_ID)
    os.setuid(STUDENT_ID)

    libc = ctypes.CDLL(None, use_errno=True)
    # PR_SET_NO_NEW_PRIVS prevents exec from elevating the child.
    if libc.prctl(38, 1, 0, 0, 0) != 0:
        raise RuntimeError("Could not restrict privileges")

    seccomp = ctypes.CDLL("libseccomp.so.2")
    seccomp.seccomp_init.argtypes = [ctypes.c_uint32]
    seccomp.seccomp_init.restype = ctypes.c_void_p
    seccomp.seccomp_syscall_resolve_name.argtypes = [ctypes.c_char_p]
    seccomp.seccomp_rule_add.argtypes = [ctypes.c_void_p, ctypes.c_uint32, ctypes.c_int, ctypes.c_uint]
    seccomp.seccomp_rule_add_array.argtypes = [
        ctypes.c_void_p, ctypes.c_uint32, ctypes.c_int, ctypes.c_uint,
        ctypes.POINTER(ArgumentComparison),
    ]
    seccomp.seccomp_load.argtypes = [ctypes.c_void_p]
    seccomp.seccomp_release.argtypes = [ctypes.c_void_p]
    policy = seccomp.seccomp_init(DENIED)
    if not policy:
        raise RuntimeError("Could not initialise syscall policy")
    try:
        for name in SYSCALLS:
            number = seccomp.seccomp_syscall_resolve_name(name.encode())
            if number >= 0 and seccomp.seccomp_rule_add(policy, ALLOW, number, 0) != 0:
                raise RuntimeError("Could not configure syscall policy")
        # Only stdin and the two captured output streams may be writable.
        write_flags = os.O_ACCMODE | os.O_CREAT | os.O_TRUNC | os.O_APPEND
        for name, arg in [("open", 1), ("openat", 2)]:
            number = seccomp.seccomp_syscall_resolve_name(name.encode())
            read_only = ArgumentComparison(arg, 7, write_flags, os.O_RDONLY)  # SCMP_CMP_MASKED_EQ
            if number >= 0 and seccomp.seccomp_rule_add_array(policy, ALLOW, number, 1, ctypes.byref(read_only)) != 0:
                raise RuntimeError("Could not restrict file access")
        # CPython marks opened script files close-on-exec with FIOCLEX.
        # Leave every other ioctl denied.
        ioctl = seccomp.seccomp_syscall_resolve_name(b"ioctl")
        close_on_exec = ArgumentComparison(1, 4, termios.FIOCLEX, 0)  # SCMP_CMP_EQ
        if seccomp.seccomp_rule_add_array(policy, ALLOW, ioctl, 1, ctypes.byref(close_on_exec)) != 0:
            raise RuntimeError("Could not configure close-on-exec")
        if seccomp.seccomp_load(policy) != 0:
            raise RuntimeError("Could not enforce syscall policy")
    finally:
        seccomp.seccomp_release(policy)
    try:
        with socket.socket():
            raise RuntimeError("Socket creation was not blocked")
    except PermissionError:
        pass


def capture(file, limit):
    file.seek(0)
    contents = file.read(limit + 1)
    return contents[:limit], len(contents) > limit


def run_case(code, text, case_timeout_ms, address_space_bytes):
    with tempfile.TemporaryDirectory(prefix="bio-case-") as directory, \
         tempfile.TemporaryFile() as stdin, tempfile.TemporaryFile() as stdout, tempfile.TemporaryFile() as stderr:
        folder = Path(directory)
        folder.chmod(0o755)
        solution = folder / "solution.py"
        solution.write_text(code, encoding="utf-8")
        solution.chmod(0o444)
        stdin.write(text.encode("utf-8", errors="replace"))
        stdin.seek(0)
        timeout_seconds = case_timeout_ms / 1000
        started = time.monotonic()
        try:
            child = subprocess.run(
                [sys.executable, "-I", "-S", "-B", "-u", "-X", "utf8", "solution.py"],
                cwd=directory, stdin=stdin, stdout=stdout, stderr=stderr,
                env={"PATH": "/usr/bin:/bin", "HOME": directory},
                preexec_fn=lambda: restrict_process(address_space_bytes),
                timeout=timeout_seconds, check=False,
            )
        except subprocess.TimeoutExpired:
            message = f"Time limit exceeded ({timeout_seconds:g} seconds)."
            return {
                "status": "timeout", "stdout": "",
                "stderr": base64.b64encode(message.encode("ascii")).decode("ascii"),
                "durationMs": case_timeout_ms,
            }
        duration_ms = round((time.monotonic() - started) * 1000)
        output, overflow = capture(stdout, OUTPUT_LIMIT)
        errors, error_overflow = capture(stderr, ERROR_LIMIT)
        errors = errors.replace((str(folder) + "/").encode(), b"")
        messages = []
        if overflow:
            messages.append(b"Output exceeded the 64 KiB limit.")
        if error_overflow:
            messages.append(b"Error output exceeded the 16 KiB limit.")
        if child.returncode != 0 and not errors and not messages:
            messages.append(b"Python stopped unexpectedly.")
        errors = b"\n".join(part for part in [errors, *messages] if part)
        return {
            "status": "error" if child.returncode or messages else "complete",
            "stdout": base64.b64encode(output).decode("ascii"),
            "stderr": base64.b64encode(errors).decode("ascii"),
            "durationMs": duration_ms,
        }


def main():
    if not sys.platform.startswith("linux") or os.geteuid() != 0:
        raise RuntimeError("BIO requires a root launcher in a dedicated Linux sandbox")
    os.umask(0o077)
    request_path = Path("/tmp/bio-python-request.json")
    toolbox_owner = request_path.stat()
    if toolbox_owner.st_uid == STUDENT_ID:
        raise RuntimeError("BIO requires separate toolbox and student identities")
    request_path.chmod(0o600)
    payload = json.loads(request_path.read_text(encoding="utf-8"))
    request_path.unlink()
    limits = payload["limits"]
    case_timeout_ms = limits["caseTimeoutMs"]
    address_space_bytes = limits["addressSpaceMiB"] * 1024 * 1024
    results = [run_case(payload["code"], text, case_timeout_ms, address_space_bytes) for text in payload["inputs"]]
    response_path = Path("/tmp/bio-python-response.json")
    with response_path.open("x", encoding="utf-8") as response:
        json.dump(results, response)
    os.chown(response_path, toolbox_owner.st_uid, toolbox_owner.st_gid)


if __name__ == "__main__":
    main()
