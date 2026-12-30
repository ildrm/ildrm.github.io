import { lexer } from './vendor/marked.esm.mjs';

// Markdown is presentation only. Never pass either party's text to innerHTML,
// including the raw HTML tokens accepted by the Markdown syntax.
const OPTIONS = {gfm:true,breaks:true};
const namedEntities = Object.freeze({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:'\u00a0',copy:'©',reg:'®',trade:'™',mdash:'—',ndash:'–',hellip:'…',times:'×',divide:'÷',euro:'€',pound:'£',cent:'¢',laquo:'«',raquo:'»'});
function decodeEntities(value) {
  return String(value??'').replace(/&(?:#(x[\da-f]+|\d+)|([a-z][a-z\d]*));/gi,(entity,n,name)=>{
    if (name) return Object.hasOwn(namedEntities,name) ? namedEntities[name] : entity;
    const hex = n[0].toLowerCase()==='x';
    const cp = Number.parseInt(hex?n.slice(1):n,hex?16:10);
    return cp>0 && cp<=0x10ffff && !(cp>=0xd800 && cp<=0xdfff) ? String.fromCodePoint(cp) : '\ufffd';
  });
}

export function safeLink(value) {
  // Explicit web/mail links only. No script, data, file, blob, relative or
  // protocol-relative destinations; no loads are triggered by rendering a link.
  const source=decodeEntities(value).trim();
  if (!/^(https?:\/\/|mailto:)/i.test(source) || /[\u0000-\u0020\u007f]/.test(source)) return null;
  try {
    const url=new URL(source);
    if (!['https:','http:','mailto:'].includes(url.protocol)) return null;
    if (url.username || url.password) return null;
    return url.href;
  } catch { return null; }
}

export function tokenizeMessage(source) {
  return lexer(String(source??''), OPTIONS);
}

function element(doc,tag,cls) {
  const node=doc.createElement(tag);
  if(cls) node.className=cls;
  return node;
}
function text(parent,value) { parent.append(parent.ownerDocument.createTextNode(String(value??''))); }
function direction(node) { node.dir='auto'; return node; }
function mono(node) { node.dir='ltr'; return node; }
function renderText(parent, value) { text(parent,decodeEntities(value)); }

function children(parent, tokens, options, block=false) {
  const doc=parent.ownerDocument;
  for (const token of tokens||[]) {
    const nested=token.tokens;
    switch(token.type) {
      case 'space': break;
      case 'paragraph': {
        const node=direction(element(doc,'p'));
        children(node,nested||[{type:'text',text:token.text}],options);
        parent.append(node); break;
      }
      case 'heading': {
        const depth=Math.max(1,Math.min(6,Number(token.depth)||1));
        const node=direction(element(doc,'h'+depth));
        children(node,nested||[{type:'text',text:token.text}],options);
        parent.append(node); break;
      }
      case 'text': {
        // List items contain block-level text tokens, sometimes with inline tokens.
        if (nested) {
          const node=block?direction(element(doc,'div','message-list-text')):parent;
          children(node,nested,options);
          if(node!==parent)parent.append(node);
        } else renderText(parent,token.text);
        break;
      }
      case 'escape': text(parent,token.text??token.raw); break;
      case 'br': parent.append(element(doc,'br'));break;
      case 'hr': parent.append(element(doc,'hr'));break;
      case 'strong':
      case 'em':
      case 'del': {
        const node=element(doc,token.type==='del'?'s':token.type);
        children(node,nested||[{type:'text',text:token.text}],options);
        parent.append(node);break;
      }
      case 'codespan': {
        const code=element(doc,'code','message-inline-code');
        code.textContent=token.text;
        parent.append(code);break;
      }
      case 'code': parent.append(codeBlock(doc,token,options));break;
      case 'blockquote': {
        const node=direction(element(doc,'blockquote'));
        children(node,nested,options,true);parent.append(node);break;
      }
      case 'list': {
        const list=element(doc,token.ordered?'ol':'ul');
        if(token.ordered && Number.isSafeInteger(token.start))list.start=token.start;
        for(const item of token.items||[]) {
          const li=direction(element(doc,'li',item.task?'message-task':''));
          children(li,item.tokens||[{type:'text',text:item.text}],options,true);
          list.append(li);
        }
        parent.append(list);break;
      }
      case 'checkbox': {
        // Read-only task marker; never an interactive form field.
        const marker=element(doc,'span','message-checkbox');
        marker.textContent=token.checked?'☑':'☐';
        marker.setAttribute('role','img');
        marker.setAttribute('aria-label',token.checked?'Completed':'Not completed');
        parent.append(marker);text(parent,' ');break;
      }
      case 'table': parent.append(table(doc,token,options));break;
      case 'link': {
        const href=safeLink(token.href);
        const node=element(doc,href?'a':'span',href?'message-link':'message-unsafe-link');
        if(href){node.href=href;node.target='_blank';node.rel='noopener noreferrer';if(token.title)node.title=decodeEntities(token.title);}
        children(node,nested||[{type:'text',text:token.text}],options);
        parent.append(node);break;
      }
      case 'image': {
        // Keep privacy: external images must not make an unsolicited request.
        // Display their Markdown source literally rather than silently dropping it.
        const node=element(doc,'span','message-image-reference');
        node.textContent=token.raw;
        parent.append(node);break;
      }
      case 'html': {
        const node=element(doc,token.block?'div':'span','message-literal-html');
        node.textContent=token.raw??token.text;
        parent.append(node);break;
      }
      default: text(parent,token.raw??token.text);break;
    }
  }
}

function codeBlock(doc,token,{streaming}) {
  const box=mono(element(doc,'div','message-code-block'));
  const header=element(doc,'div','message-code-header');
  const label=element(doc,'span','message-code-language');
  // The fence's info string is display text only. Never use it as markup or a class.
  const language=String(token.lang||'').trim().split(/\s+/)[0].slice(0,40);
  label.textContent=language||'Code';
  header.append(label);
  const pre=mono(element(doc,'pre'));
  pre.tabIndex=0;
  pre.setAttribute('aria-label',language?language+' code':'Code block');
  const code=element(doc,'code');
  code.textContent=String(token.text??'');
  pre.append(code);
  if(!streaming) {
    const copy=element(doc,'button','message-code-copy');
    copy.type='button';
    copy.textContent='Copy';
    copy.setAttribute('aria-label',language?'Copy '+language+' code':'Copy code');
    copy.addEventListener('click',async()=>{
      try {
        await doc.defaultView.navigator.clipboard.writeText(code.textContent);
        copy.textContent='Copied';
      } catch {
        // If clipboard permission is unavailable, select the exact code for a
        // normal Ctrl/Cmd+C. No deprecated copying or network requests.
        try {
          const range=doc.createRange();range.selectNodeContents(code);
          const selection=doc.defaultView.getSelection();
          selection.removeAllRanges();selection.addRange(range);
          copy.textContent='Selected — copy';
        } catch { copy.textContent='Select code to copy'; }
      }
    });
    header.append(copy);
  }
  box.append(header,pre);
  return box;
}

function table(doc,token,options) {
  const wrap=element(doc,'div','message-table-scroll');
  wrap.tabIndex=0;wrap.setAttribute('role','region');wrap.setAttribute('aria-label','Markdown table');
  const node=element(doc,'table'),head=element(doc,'thead'),body=element(doc,'tbody');
  function row(cells,header) {
    const tr=element(doc,'tr');
    for(const cell of cells) {
      const td=direction(element(doc,header?'th':'td'));
      if(header)td.scope='col';
      if(['left','center','right'].includes(cell.align))td.style.textAlign=cell.align;
      children(td,cell.tokens||[{type:'text',text:cell.text}],options);
      tr.append(td);
    }
    return tr;
  }
  head.append(row(token.header,true));
  for(const cells of token.rows)body.append(row(cells,false));
  node.append(head,body);wrap.append(node);return wrap;
}

// CommonMark treats an unterminated fenced block as code up to end-of-input.
// Re-lex the accumulated raw text, never individual chunks, so split backticks,
// nested spans, tables and a fence stopped mid-stream all stay valid.
export function renderMessage(target, source, {streaming=false}={}) {
  const raw=String(source??'');
  const doc=target.ownerDocument;
  if (!raw) {target.replaceChildren();return;}
  try {
    const fragment=doc.createDocumentFragment();
    children(fragment,tokenizeMessage(raw),{streaming},true);
    target.replaceChildren(fragment);
  } catch {
    // Invalid/unexpected tokenizer input must never prevent chat from working.
    target.textContent=raw;
  }
}
