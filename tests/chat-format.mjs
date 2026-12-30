import assert from 'node:assert/strict';
import { renderMessage, safeLink, tokenizeMessage } from '../chat-format.mjs';
import { boundedMessages } from '../chat-core.mjs';

// Minimal DOM test double: the renderer must build typed nodes and text, never
// use innerHTML. The browser preview separately verifies the actual layout.
class Node {
  constructor(doc, tag, value=''){this.ownerDocument=doc;this.tagName=tag;this.value=value;this.childNodes=[];this.attrs={};this.style={};this.listeners={};this.className='';}
  append(...nodes){for(const node of nodes){if(node.tagName==='#fragment')this.append(...node.childNodes);else this.childNodes.push(node);}}
  replaceChildren(...nodes){this.childNodes=[];this.value='';this.append(...nodes);}
  setAttribute(name,value){this.attrs[name]=String(value);}
  addEventListener(name,fn){this.listeners[name]=fn;}
  set textContent(value){this.value=String(value);this.childNodes=[];}
  get textContent(){return this.value+this.childNodes.map(n=>n.textContent).join('');}
  set innerHTML(_){throw new Error('Forbidden unsafe rendering');}
}
let copied=null;
const doc={
  createElement:tag=>new Node(doc,tag),
  createTextNode:value=>new Node(doc,'#text',value),
  createDocumentFragment:()=>new Node(doc,'#fragment'),
  defaultView:{navigator:{clipboard:{writeText:async value=>{copied=value;}}}},
};
const make=()=>doc.createElement('div');
function find(node,tag){return [...(node.tagName===tag?[node]:[]),...node.childNodes.flatMap(c=>find(c,tag))];}
const source=[
  '## Compile C++','Use `g++` and **keep** the indentation.','',
  '```cpp','#include <iostream>','int main() {','\tstd::cout << "Hello";','  return 0;','}','```','',
  '1. Save as `main.cpp`','2. Compile',
  '   - Run `g++ main.cpp -o main`','',
  '> Then execute the program.','','| Tool | Purpose |','|---|---|','| `g++` | Compiler |','','Use \u0060\u0060literal ` tick\u0060\u0060 and \\*literal asterisk\\*.',
].join('\n');
const codeExpected=['#include <iostream>','int main() {','\tstd::cout << "Hello";','  return 0;','}'].join('\n');
let box=make();renderMessage(box,source);
assert.equal(find(box,'h2')[0].textContent,'Compile C++');
assert.equal(find(box,'strong')[0].textContent,'keep');
assert.equal(find(box,'pre').length,1);
assert.equal(find(box,'pre')[0].textContent,codeExpected,'preserve tabs, angle brackets and quotes');
assert.equal(find(box,'ol').length,1);assert.equal(find(box,'ul').length,1);
assert.equal(find(box,'blockquote').length,1);assert.equal(find(box,'table').length,1);
assert(find(box,'code').some(n=>n.textContent==='literal ` tick'));
assert(box.textContent.includes('*literal asterisk*'));
assert.equal(find(box,'button').length,1);
await find(box,'button')[0].listeners.click();assert.equal(copied,codeExpected);
assert.equal(find(box,'button')[0].textContent,'Copied');
// Streaming fragments: re-render every prefix (including a split fence). All
// partially formed Markdown must be displayable without emitting HTML or errors.
for(let i=1;i<=source.length;i++){
  const temp=make();renderMessage(temp,source.slice(0,i),{streaming:true});
  assert.equal(find(temp,'button').length,0);
  assert.equal(find(temp,'script').length,0);
}
box=make();renderMessage(box,'```bash\n  echo "unfinished"\n\t# comment');
assert.equal(find(box,'pre')[0].textContent,'  echo "unfinished"\n\t# comment');
assert.equal(find(box,'button').length,1);
box=make();renderMessage(box,'Use one unmatched backtick: ` and newline\nNext line');
assert(box.textContent.includes('backtick: `'));assert.equal(find(box,'br').length,1);
box=make();renderMessage(box,'~~~python\nprint("hello")\n~~~');
assert.equal(find(box,'pre')[0].textContent,'print("hello")');
box=make();renderMessage(box,'> **Quote**\n\n- [x] Completed\n- [ ] Pending\n\nText &lt; &amp; &#x1F600;');
assert(box.textContent.includes('☑'));assert(box.textContent.includes('☐'));assert(box.textContent.includes('Text < & 😀'));
// Both raw HTML and links are untrusted; rendering must never create a script,
// form, image, iframe or unsafe anchor, nor trigger an external image load.
box=make();renderMessage(box,'<script>alert(1)</script>\n\n<img src=x onerror=alert(1)>\n\n[bad](javascript:alert(1)) [encoded](javascript&#58;alert(1)) [data](data:text/html,test) ![tracking](https://example.com/image.png) [good](https://example.com/docs)');
for(const tag of ['script','img','iframe','form','input'])assert.equal(find(box,tag).length,0);
assert.equal(find(box,'a').length,1);
assert.equal(find(box,'a')[0].href,'https://example.com/docs');
assert.equal(find(box,'a')[0].rel,'noopener noreferrer');
assert(box.textContent.includes('<script>alert(1)</script>'));assert(box.textContent.includes('![tracking]'));
for(const target of ['javascript:alert(1)','javascript&#58;alert(1)','data:text/html,x','file:///secret','//example.com','/relative','https://user:pw@example.com','java\nscript:alert(1)','https://example.com/\nabc'])assert.equal(safeLink(target),null);
assert.equal(safeLink('mailto:hello@example.com'),'mailto:hello@example.com');
assert.equal(safeLink('https://example.com/?x=1&amp;y=2'),'https://example.com/?x=1&y=2');
assert.equal(tokenizeMessage('```js\nalert(1)')[0].type,'code');
box=make();renderMessage(box,'این متن فارسی است.\n\n```python\nprint(1)\n```');
assert.equal(find(box,'p')[0].dir,'auto');assert.equal(find(box,'pre')[0].dir,'ltr');
const rawInput='    // user code\n    int x = 1;\n';
assert.equal(boundedMessages([{role:'user',content:rawInput}]).at(-1).content,rawInput,'raw Markdown and indentation stay in local model history');
console.log('PASS: Markdown, inline and fenced code, unfinished fences, split streaming tokens, copy, escaped characters, line breaks, lists, tables, RTL-safe block directions, HTML/link/image safety, raw history');
