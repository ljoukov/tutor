<script lang="ts">
  import PythonScratchpad from '#lib/components/text/PythonScratchpad.svelte';
  let { questionNumber, ...editor }: {
    questionNumber: number; code: string; onchange: (value: string) => void;
    input: string; oninput: (value: string) => void; readonly: boolean;
  } = $props();
</script>

<PythonScratchpad label={`Question ${questionNumber} Python program`} {...editor} />
