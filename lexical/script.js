var C_KW="auto break case char const continue default do double else enum extern float for goto if inline int long register restrict return short signed sizeof static struct switch typedef union unsigned void volatile while _Bool _Complex _Imaginary".split(" ");
var CPP_ONLY="alignas alignof and and_eq asm bitand bitor bool catch class compl concept constexpr const_cast decltype delete dynamic_cast explicit export false friend mutable namespace new noexcept not not_eq nullptr operator or or_eq private protected public reinterpret_cast requires static_assert static_cast template this thread_local throw true try typeid typename using virtual wchar_t xor xor_eq".split(" ");
var KW={c:new Set(C_KW),cpp:new Set(C_KW.filter(function(w){return !/^(restrict|_Bool|_Complex|_Imaginary)$/.test(w)}).concat(CPP_ONLY))};
var OPS=["<<=",">>=","...","->*","<=>","->","++","--","<<",">>","<=",">=","==","!=","&&","||","+=","-=","*=","/=","%=","&=","|=","^=","::",".*","+","-","*","/","%","=","<",">","!","~","&","|","^","?",":","."];
var INFO={
keyword:["Keyword","A reserved word with a built-in meaning. You cannot use it as a variable name."],
identifier:["Identifier","A name you (or a library) chose for a variable, function, type or label."],
number:["Number","A numeric literal: whole numbers, decimals, hex (0x…), binary (0b…) and suffixes like f or UL."],
string:["String","Text inside double quotes. It may have a prefix such as L, u8 or R (raw string in C++)."],
char:["Character","A single character inside single quotes, like 'a' or '\\n'."],
operator:["Operator","A symbol that does work on values, like + for adding or == for comparing."],
punct:["Punctuation","A symbol that organizes code: brackets, braces, commas and semicolons."],
preproc:["Preprocessor","A line starting with # (like #include). It is handled before normal compiling."],
comment:["Comment","Notes for people. The compiler ignores them."],
error:["Error","This text cannot form a valid token. Check for a typo or an unclosed quote."]};
var SAMPLES={
c:{"Hello, world":'#include <stdio.h>\n\nint main(void) {\n    printf("Hello, world!\\n");\n    return 0;\n}',
"Loop and math":'// sum of 1 to 10\nint sum = 0;\nfor (int i = 1; i <= 10; i++) {\n    sum += i * 2;\n}\nfloat pi = 3.14f;\nunsigned mask = 0xFF & ~0x0F;',
"With an error":'int total = 5 @ 3;\nchar *s = "never closed;\n'},
cpp:{"Hello, world":'#include <iostream>\n\nint main() {\n    std::cout << "Hello, world!" << std::endl;\n    return 0;\n}',
"Class":'/* a tiny class */\nclass Dog {\npublic:\n    void bark() const { std::cout << "Woof\\n"; }\n};\nauto big = 1\'000\'000;\nbool ok = nullptr == nullptr;',
"With an error":'int total = 5 @ 3;\nstd::string s = "never closed;\n'}};
var lang="c",filter=null,toks=[],sel=-1;
var $=function(i){return document.getElementById(i)};
function esc(s){return s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")}

function lex(src,L){
 var t=[],i=0,line=1,col=1,n=src.length,cpp=L==="cpp",lineStart=true;
 var sep=cpp?"'":"";
 var numRe=new RegExp("^(0[xX][0-9a-fA-F"+sep+"]+|0[bB][01"+sep+"]+|(?:[0-9][0-9"+sep+"]*\\.?[0-9"+sep+"]*|\\.[0-9][0-9"+sep+"]*)(?:[eE][+-]?[0-9]+)?)[uUlLfF]*");
 function adv(s){for(var k=0;k<s.length;k++){if(s[k]==="\n"){line++;col=1}else col++}}
 function push(type,text,msg){t.push({type:type,text:text,line:line,col:col,msg:msg});adv(text);i+=text.length}
 function quoted(q,start){var j=start+1;while(j<n&&src[j]!==q&&src[j]!=="\n"){if(src[j]==="\\"&&j+1<n&&src[j+1]!=="\n")j++;j++}
  return src[j]===q?j+1:-1}
 while(i<n){
  var ch=src[i],rest=src.slice(i),m;
  if(ch==="\n"){adv(ch);i++;lineStart=true;continue}
  if(/\s/.test(ch)){adv(ch);i++;continue}
  if(rest.startsWith("//")){m=rest.match(/^\/\/(?:\\\n|[^\n])*/)[0];push("comment",m);continue}
  if(rest.startsWith("/*")){var e=src.indexOf("*/",i+2);if(e<0)push("error",rest,"Comment is never closed with */");else push("comment",src.slice(i,e+2));lineStart=false;continue}
  if(ch==="#"&&lineStart){m=rest.match(/^#(?:\\\n|[^\n])*/)[0].replace(/\s+$/,"");push("preproc",m);continue}
  lineStart=false;
  if(/[A-Za-z_]/.test(ch)){
   m=rest.match(/^[A-Za-z_][A-Za-z_0-9]*/)[0];
   var nx=src[i+m.length];
   if(nx==='"'||nx==="'"){
    var rawOk=cpp&&nx==='"'&&/^(u8R|uR|UR|LR|R)$/.test(m);
    if(rawOk){var p=src.indexOf("(",i+m.length+1),d=p<0?"":src.slice(i+m.length+1,p),end=p<0?-1:src.indexOf(")"+d+'"',p);
     if(end>=0){push("string",src.slice(i,end+d.length+2));continue}
     push("error",rest,"Raw string is never closed");continue}
    if(/^(L|u8|u|U)$/.test(m)&&(cpp||nx==='"'||m!=="u8")){
     var q=quoted(nx,i+m.length);
     if(q<0){push("error",src.slice(i,src.indexOf("\n",i)<0?n:src.indexOf("\n",i)),"Quote is never closed on this line");continue}
     push(nx==='"'?"string":"char",src.slice(i,q));continue}}
   push(KW[L].has(m)?"keyword":"identifier",m);continue}
  if(/[0-9]/.test(ch)||(ch==="."&&/[0-9]/.test(src[i+1]||""))){m=rest.match(numRe)[0];push("number",m);continue}
  if(ch==='"'||ch==="'"){var q2=quoted(ch,i);
   if(q2<0){var nl=src.indexOf("\n",i);push("error",src.slice(i,nl<0?n:nl),"Quote is never closed on this line");continue}
   push(ch==='"'?"string":"char",src.slice(i,q2));continue}
  var op=null;
  for(var k=0;k<OPS.length;k++){var o=OPS[k];if(!cpp&&(o==="::"||o===".*"||o==="->*"||o==="<=>"))continue;if(rest.startsWith(o)){op=o;break}}
  if(op){push("operator",op);continue}
  if("()[]{};,".indexOf(ch)>=0){push("punct",ch);continue}
  push("error",ch,"This character is not valid in C or C++ code here");
 }
 return t}

function render(){
 var src=$("src").value;toks=lex(src,lang);sel=-1;
 var out="",last=0,counts={};
 toks.forEach(function(k,idx){
  var s=src.indexOf(k.text,last);if(s<last||s<0)s=last;
  out+=esc(src.slice(last,s));
  out+='<span class="t '+k.type+'" data-i="'+idx+'" title="'+INFO[k.type][0]+'">'+esc(k.text)+'</span>';
  last=s+k.text.length;counts[k.type]=(counts[k.type]||0)+1});
 out+=esc(src.slice(last));
 $("view").innerHTML=out||'<span style="color:var(--mute)">Start typing to see tokens appear.</span>';
 var ch="";Object.keys(INFO).forEach(function(ty){if(counts[ty])ch+='<button class="chip '+ty+'" data-f="'+ty+'" aria-pressed="'+(filter===ty)+'">'+INFO[ty][0]+' '+counts[ty]+'</button>'});
 $("chips").innerHTML=ch;
 $("sum").textContent=toks.length+" token"+(toks.length===1?"":"s")+" found in "+(src?src.split("\n").length:0)+" line(s)."+(counts.error?" Some tokens are errors.":"");
 rows()}
function rows(){
 var h="";toks.forEach(function(k,idx){if(filter&&k.type!==filter)return;
  h+='<tr data-i="'+idx+'"'+(idx===sel?' class="on"':'')+'><td>'+(idx+1)+'</td><td class="lx">'+esc(k.text.length>60?k.text.slice(0,60)+"…":k.text)+'</td><td><span class="t '+k.type+'">'+INFO[k.type][0]+'</span></td><td>'+k.line+":"+k.col+"</td></tr>"});
 $("rows").innerHTML=h||'<tr><td colspan="4" style="color:var(--mute)">No tokens to show.</td></tr>'}
function pick(idx){
 var k=toks[idx];if(!k)return;sel=idx;
 document.querySelectorAll("#view .t").forEach(function(e){e.classList.toggle("on",+e.dataset.i===idx)});
 var info=INFO[k.type],x=$("exp");
 x.style.setProperty("--h",{keyword:265,identifier:205,number:30,string:145,char:170,operator:340,punct:50,preproc:15,comment:220,error:0}[k.type]);
 var lx=k.text.length>50?k.text.slice(0,50)+"…":k.text;
 x.innerHTML='<code>'+esc(lx)+'</code> is a <b>'+info[0]+'</b> token at line '+k.line+', column '+k.col+'.<br>'+(k.type==="error"?'<span class="err">'+esc(k.msg)+'. </span>':"")+esc(info[1])+
  (k.type==="keyword"&&lang==="cpp"&&!KW.c.has(k.text)?" (This one is only a keyword in C++.)":"")+
  (k.type==="identifier"&&lang==="c"&&KW.cpp.has(k.text)?" (In C++ this word would be a keyword.)":"");
 rows()}
function fillEx(){var s=$("ex");s.innerHTML='<option value="">Choose…</option>';Object.keys(SAMPLES[lang]).forEach(function(k){var o=document.createElement("option");o.value=k;o.textContent=k;s.appendChild(o)})}
function setLang(l){lang=l;$("bc").setAttribute("aria-pressed",l==="c");$("bp").setAttribute("aria-pressed",l==="cpp");fillEx();render()}
$("bc").onclick=function(){setLang("c")};$("bp").onclick=function(){setLang("cpp")};
$("ex").onchange=function(){var v=this.value;if(v){$("src").value=SAMPLES[lang][v];filter=null;render()}};
$("clr").onclick=function(){$("src").value="";filter=null;render();$("src").focus()};
$("src").oninput=render;
$("view").onclick=function(e){var s=e.target.closest(".t");if(s)pick(+s.dataset.i)};
$("rows").onclick=function(e){var r=e.target.closest("tr");if(r&&r.dataset.i)pick(+r.dataset.i)};
$("chips").onclick=function(e){var b=e.target.closest(".chip");if(!b)return;filter=filter===b.dataset.f?null:b.dataset.f;render()};
$("src").value=SAMPLES.c["Hello, world"];fillEx();render();
