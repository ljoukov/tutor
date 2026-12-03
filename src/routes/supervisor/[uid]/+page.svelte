<script lang="ts">
	import StudentReportView from '#lib/supervisor/report/StudentReportView.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head><title>{data.report.student.name} · BIO Supervisor</title></svelte:head>
<StudentReportView report={data.report}/>
