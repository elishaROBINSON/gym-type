import * as React from 'react';
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {Button,buttonVariants} from './components/ui/button';
import {Select,SelectTrigger,SelectValue,SelectContent,SelectItem} from './components/ui/select';

// Mount real shadcn Buttons first, then the existing application attaches its handlers.
for(const original of Array.from(document.querySelectorAll<HTMLButtonElement>('header button,.toolbar button,.flow-controls button'))){
  const host=document.createElement('span');host.className='ui-button-host';
  const props=Object.fromEntries(Array.from(original.attributes).filter(a=>a.name!=='class').map(a=>[a.name,a.value]));
  const primary=original.id==='next';
  original.replaceWith(host);
  flushSync(()=>createRoot(host).render(<Button {...props} className={'ui-button '+original.className} variant={primary?'default':original.id==='landscapeScene'?'outline':'ghost'} size={original.id==='theme'?'icon':'default'} dangerouslySetInnerHTML={{__html:original.innerHTML}}/>));
}

function Filter({native}:{native:HTMLSelectElement}){
  const [value,setValue]=React.useState(native.value);
  const [open,setOpen]=React.useState(false);
  const [options,setOptions]=React.useState(()=>Array.from(native.options).map(o=>({value:o.value,label:o.text,disabled:o.disabled})));
  React.useEffect(()=>{
    const sync=()=>{setValue(native.value);setOptions(Array.from(native.options).map(o=>({value:o.value,label:o.text,disabled:o.disabled})));};
    const observer=new MutationObserver(sync);observer.observe(native,{childList:true,subtree:true,attributes:true});
    native.addEventListener('ui:sync',sync);native.addEventListener('change',sync);
    return()=>{observer.disconnect();native.removeEventListener('ui:sync',sync);native.removeEventListener('change',sync);};
  },[]);
  return <Select open={open} onOpenChange={setOpen} value={value} onValueChange={next=>{
    // Release the dropdown's focus/scroll lock before the editor receives focus.
    flushSync(()=>setOpen(false));
    native.value=next;native.dispatchEvent(new Event('change',{bubbles:true}));
  }}>
    <SelectTrigger className="ui-select-trigger" aria-label={native.getAttribute('aria-label')||undefined}><SelectValue/></SelectTrigger>
    <SelectContent className="ui-select-content">{options.map(o=><SelectItem key={o.value} value={o.value} disabled={o.disabled}>{o.label}</SelectItem>)}</SelectContent>
  </Select>;
}
for(const native of Array.from(document.querySelectorAll<HTMLSelectElement>('.toolbar select'))){
  native.hidden=true;
  const host=document.createElement('span');host.className='ui-select-host';native.after(host);
  flushSync(()=>createRoot(host).render(<Filter native={native}/>));
}
// Dynamically-created library actions share the same shadcn Button variants.
const styleLibrary=()=>document.querySelectorAll<HTMLButtonElement>('#library button:not([data-ui])').forEach(button=>{button.dataset.ui='button';button.className=buttonVariants({variant:'outline',size:'sm'})+' ui-button';});
new MutationObserver(styleLibrary).observe(document.getElementById('library')!,{childList:true,subtree:true});
