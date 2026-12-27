export function clarityProjectId(): string | null {
  const id = process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID;
  return typeof id === 'string' && id.trim() !== '' ? id.trim() : null;
}

export function claritySnippet(projectId: string, schedule = 'function(load){load()}'): string {
  const id = JSON.stringify(projectId.replace(/[^a-zA-Z0-9]/g, ''));
  return `(function(c,l,a,r,i,schedule){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};schedule(function(){var t=l.createElement(r),y=l.getElementsByTagName(r)[0];t.async=1;t.src="https://www.clarity.ms/tag/"+i;y.parentNode.insertBefore(t,y)});})(window,document,"clarity","script",${id},${schedule});`;
}
