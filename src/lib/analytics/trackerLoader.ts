export const DEFER_LANDING_TRACKERS_HEADER = 'x-defer-landing-trackers';
export const LANDING_PAGE_HEADER = 'x-landing-page';

/**
 * The gap between one tracker and the next. Below the 1.2s INP window the next tracker lands
 * back inside the interaction the browser is timing; 1.5s keeps the first tap paying for GTM
 * alone, and every conversion event still queues on its stub while its script is in flight.
 */
export const TRACKER_GAP_MS = 1500;

export const deferredTrackerLoader = `function(load){
  var w=window;
  var s=w.__deferredTrackers||(w.__deferredTrackers={q:[],done:false,idle:false,gap:false});
  function idle(fn){
    if(typeof w.requestIdleCallback==='function'){w.requestIdleCallback(fn,{timeout:2000});}
    else{w.setTimeout(fn,200);}
  }
  function schedule(){
    if(s.idle||s.gap||!s.q.length)return;
    s.idle=true;
    idle(run);
  }
  function run(){
    s.idle=false;
    var fn=s.q.shift();
    if(fn){try{fn();}catch(e){}}
    if(s.q.length){s.gap=true;w.setTimeout(function(){s.gap=false;schedule();},${TRACKER_GAP_MS});}
  }
  s.q.push(load);
  if(s.done){schedule();return;}
  function start(){
    ['pointerdown','keydown','touchstart','wheel'].forEach(function(e){w.removeEventListener(e,start,true)});
    if(s.done)return;
    s.done=true;
    schedule();
  }
  ['pointerdown','keydown','touchstart','wheel'].forEach(function(e){w.addEventListener(e,start,{capture:true,passive:true})});
}`;
