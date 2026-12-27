export function gtmSnippet(containerId: string, schedule = 'function(load){load()}'): string {
  const id = JSON.stringify(containerId.replace(/[^\w-]/g, ''));
  return `(function(w,d,s,l,i,schedule){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});schedule(function(){var f=d.getElementsByTagName(s)[0],j=d.createElement(s);j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i;f.parentNode.insertBefore(j,f)});})(window,document,'script','dataLayer',${id},${schedule});`;
}
