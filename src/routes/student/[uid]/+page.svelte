<script lang="ts">
	import StudentReportView from '#lib/supervisor/report/StudentReportView.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head><title>{data.student.name} · BIO Supervisor</title></svelte:head>
<StudentReportView student={data.student} date={data.date} today={data.today} days={data.days} report={data.report} feedback={data.feedback}
  analysis={data.analysis} quality={data.quality} progress={data.progress} paperMarks={data.paperMarks} written={data.written}/>
