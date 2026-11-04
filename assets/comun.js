/* Electrónica Digital · utilidades compartidas */
window.ED=(function(){
  'use strict';
  function $(s,r){return (r||document).querySelector(s);}
  function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s));}
  var store={
    get:function(k,d){try{var v=localStorage.getItem(k);return v==null?d:JSON.parse(v);}catch(e){return d;}},
    set:function(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
  };
  function css(name){return getComputedStyle(document.documentElement).getPropertyValue(name).trim();}
  /* Ajusta un canvas a su tamaño en pantalla y devuelve el contexto en px CSS */
  function canvas(cv){
    var dpr=window.devicePixelRatio||1,w=cv.clientWidth||600,h=cv.clientHeight||260;
    cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);
    var c=cv.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);
    return {c:c,w:w,h:h};
  }
  /* Vuelve a dibujar cuando cambia el tema o el tamaño */
  function redrawOn(els,fn){
    try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',fn);}catch(e){}
    try{new MutationObserver(fn).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});}catch(e){}
    if(window.ResizeObserver){var ro=new ResizeObserver(function(){fn();});els.forEach(function(el){ro.observe(el);});}
    else window.addEventListener('resize',fn);
  }
  /* Generador pseudoaleatorio con semilla (para que el ruido sea repetible) */
  function rng(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;var t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
  function gauss(r){var u=0,v=0;while(!u)u=r();while(!v)v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);}
  /* Cuestionario de opción múltiple con retroalimentación */
  function quiz(root,scoreEl,Q){
    root.innerHTML=Q.map(function(q,i){
      return '<div class="q" data-q="'+i+'"><b>'+(i+1)+'. '+q.q+'</b><div class="opts">'+
        q.o.map(function(o,j){return '<button type="button" data-o="'+j+'">'+o+'</button>';}).join('')+
        '</div><p class="why" hidden></p></div>';
    }).join('');
    var done=0,right=0;
    scoreEl.innerHTML='Contestadas: <b>0</b> de '+Q.length;
    root.addEventListener('click',function(e){
      var b=e.target.closest('button[data-o]');if(!b||b.disabled)return;
      var card=b.closest('.q'),q=Q[+card.dataset.q],j=+b.dataset.o;
      $$('button',card).forEach(function(x,k){x.disabled=true;if(k===q.a)x.classList.add('right');});
      if(j!==q.a)b.classList.add('wrong');else right++;
      done++;
      var why=$('.why',card);why.hidden=false;
      why.innerHTML=(j===q.a?'<b style="color:var(--ok)">Correcto.</b> ':'<b style="color:var(--bad)">No exactamente.</b> ')+q.w;
      scoreEl.innerHTML='Contestadas: <b>'+done+'</b> de '+Q.length+' · Correctas: <b>'+right+'</b>';
    });
  }
  return {$:$,$$:$$,store:store,css:css,canvas:canvas,redrawOn:redrawOn,rng:rng,gauss:gauss,quiz:quiz};
})();

/* ===== Lógica booleana compartida (Unidades 3–6) ===== */
(function(ED){
  'use strict';
  function pc(x){var c=0;while(x){c+=x&1;x>>>=1;}return c;}
  ED.pc=pc;
  /* Término de un implicante: v = valor, m = máscara de bits que no importan ("-") */
  ED.term=function(imp,names,neg){
    var n=names.length,s='';neg=neg||"'";
    for(var i=0;i<n;i++){var bit=n-1-i;if((imp.m>>bit)&1)continue;s+=names[i]+(((imp.v>>bit)&1)?'':neg);}
    return s||'1';
  };
  ED.dash=function(imp,n){var s='';for(var i=n-1;i>=0;i--)s+=((imp.m>>i)&1)?'–':(((imp.v>>i)&1)?'1':'0');return s;};
  /* Método de Quine-McCluskey con registro de cada paso */
  ED.qm=function(n,ones,dcs){
    dcs=dcs||[];var all=ones.concat(dcs.filter(function(d){return ones.indexOf(d)<0;})).sort(function(a,b){return a-b;});
    var cur=all.map(function(v){return {v:v,m:0,cov:[v],used:false};}),iters=[],every=[];
    while(cur.length){
      iters.push(cur);every=every.concat(cur);
      var next=[],key={};
      for(var i=0;i<cur.length;i++)for(var j=i+1;j<cur.length;j++){
        var a=cur[i],b=cur[j];if(a.m!==b.m)continue;var d=a.v^b.v;if(pc(d)!==1)continue;
        a.used=b.used=true;var nv=a.v&~d,nm=a.m|d,k=nv+'/'+nm;
        if(!key[k]){key[k]=1;next.push({v:nv,m:nm,cov:a.cov.concat(b.cov).filter(function(x,ix,arr){return arr.indexOf(x)===ix;}).sort(function(x,y){return x-y;}),used:false});}
      }
      cur=next;
    }
    var primes=every.filter(function(t){return !t.used;}).filter(function(t){return t.cov.some(function(c){return ones.indexOf(c)>=0;});});
    /* Implicantes primos esenciales */
    var ess=[];
    ones.forEach(function(o){var cs=primes.filter(function(p){return p.cov.indexOf(o)>=0;});if(cs.length===1&&ess.indexOf(cs[0])<0)ess.push(cs[0]);});
    /* Cobertura mínima (ramificación y acotamiento) */
    function lits(p){return n-pc(p.m);}
    var covered={};ess.forEach(function(p){p.cov.forEach(function(c){covered[c]=1;});});
    var rest=ones.filter(function(o){return !covered[o];}),best=null;
    function rec(ch,unc,lt){
      if(!unc.length){if(!best||ch.length<best.c.length||(ch.length===best.c.length&&lt<best.l))best={c:ch.slice(),l:lt};return;}
      if(best&&ch.length>=best.c.length)return;
      var pick=null,cs=null;
      unc.forEach(function(o){var c=primes.filter(function(p){return ch.indexOf(p)<0&&ess.indexOf(p)<0&&p.cov.indexOf(o)>=0;});if(!cs||c.length<cs.length){cs=c;pick=o;}});
      cs.forEach(function(p){ch.push(p);rec(ch,unc.filter(function(o){return p.cov.indexOf(o)<0;}),lt+lits(p));ch.pop();});
    }
    rec([],rest,0);
    var cover=ess.concat(best?best.c:[]);
    return {iters:iters,primes:primes,ess:ess,cover:cover,n:n,ones:ones,dcs:dcs};
  };
  ED.sop=function(cover,names,neg){if(!cover.length)return '0';return cover.map(function(p){return ED.term(p,names,neg);}).join(' + ');};
  /* Analizador de expresiones: + OR, · * & o yuxtaposición AND, ⊕ ^ XOR, ' ~ ! NOT, paréntesis, 0 y 1 */
  ED.parseBool=function(src){
    var s=String(src).replace(/\s+/g,'').replace(/[’´`]/g,"'").replace(/⨁/g,'⊕'),i=0,vars={};
    function err(msg){throw new Error(msg);}
    function peek(){return s.charAt(i);}
    function or(){var a=xor();while(peek()==='+'||peek()==='|'){i++;var b=xor();a=(function(x,y){return function(e){return x(e)|y(e);};})(a,b);}return a;}
    function xor(){var a=and();while(peek()==='^'||peek()==='⊕'){i++;var b=and();a=(function(x,y){return function(e){return x(e)^y(e);};})(a,b);}return a;}
    function and(){var a=un();while(true){var c=peek();if(c==='·'||c==='*'||c==='&'||c==='.'){i++;}else if(!(/[a-zA-Z01(~!]/.test(c)&&c!==''))break;var b=un();a=(function(x,y){return function(e){return x(e)&y(e);};})(a,b);}return a;}
    function un(){var negs=0;while(peek()==='~'||peek()==='!'){negs++;i++;}var a=atom();while(peek()==="'"){negs++;i++;}if(negs%2){var f=a;a=function(e){return 1-f(e);};}return a;}
    function atom(){
      var c=peek();
      if(c==='('){i++;var a=or();if(peek()!==')')err('Falta cerrar un paréntesis.');i++;return a;}
      if(c==='0'||c==='1'){i++;var k=+c;return function(){return k;};}
      if(/[a-zA-Z]/.test(c)){i++;var v=c.toLowerCase();vars[v]=1;return function(e){return e[v];};}
      if(c==='')err('La expresión está incompleta.');
      err('No entiendo el símbolo “'+c+'”.');
    }
    if(!s)err('Escribe una expresión.');
    var f=or();if(i<s.length)err('No entiendo el símbolo “'+s.charAt(i)+'”.');
    return {f:f,vars:Object.keys(vars).sort()};
  };
  /* Diagrama de tiempos en SVG. sig: {name, v:[...], bus:bool}. opts: {cell, cursor, marks:[índices]} */
  ED.wave=function(sigs,opts){
    opts=opts||{};var N=0;sigs.forEach(function(s){N=Math.max(N,s.v.length);});
    var cw=opts.cell||28,lw=opts.label||64,rh=30,W=lw+N*cw+8,H=sigs.length*rh+(opts.ticks?18:6),h='';
    h+='<svg class="wave-svg" viewBox="0 0 '+W+' '+H+'" width="'+W+'" height="'+H+'" role="img" aria-label="Diagrama de tiempos">';
    for(var t=0;t<=N;t++)h+='<line class="wg" x1="'+(lw+t*cw)+'" y1="0" x2="'+(lw+t*cw)+'" y2="'+(sigs.length*rh)+'"/>';
    if(opts.cursor!=null&&opts.cursor>=0)h+='<rect class="wcur" x="'+(lw+opts.cursor*cw)+'" y="0" width="'+cw+'" height="'+(sigs.length*rh)+'"/>';
    (opts.marks||[]).forEach(function(m){h+='<line class="wmark" x1="'+(lw+m*cw)+'" y1="0" x2="'+(lw+m*cw)+'" y2="'+(sigs.length*rh)+'"/>';});
    sigs.forEach(function(s,r){
      var y0=r*rh+6,y1=r*rh+rh-6,ym=(y0+y1)/2;
      h+='<text class="wn" x="4" y="'+(ym+4)+'">'+s.name+'</text>';
      if(!s.bus){
        var pts=[];for(var k=0;k<s.v.length;k++){var val=s.v[k];var y=(val===1||val==='1')?y0:(val===0||val==='0')?y1:ym;pts.push((lw+k*cw)+','+y,(lw+(k+1)*cw)+','+y);}
        h+='<polyline class="wl'+(s.cls?' '+s.cls:'')+'" points="'+pts.join(' ')+'"/>';
        for(k=0;k<s.v.length;k++)if(s.v[k]==='x'||s.v[k]==='X')h+='<rect class="wx" x="'+(lw+k*cw)+'" y="'+y0+'" width="'+cw+'" height="'+(y1-y0)+'"/>';
      }else{
        var k2=0;while(k2<s.v.length){var e=k2;while(e+1<s.v.length&&s.v[e+1]===s.v[k2])e++;var xa=lw+k2*cw,xb=lw+(e+1)*cw;
          h+='<polygon class="wb" points="'+(xa+3)+','+y0+' '+(xb-3)+','+y0+' '+xb+','+ym+' '+(xb-3)+','+y1+' '+(xa+3)+','+y1+' '+xa+','+ym+'"/>';
          if(xb-xa>14)h+='<text class="wt" x="'+((xa+xb)/2)+'" y="'+(ym+4)+'" text-anchor="middle">'+s.v[k2]+'</text>';k2=e+1;}
      }
    });
    if(opts.ticks)for(t=0;t<N;t++)h+='<text class="wtk" x="'+(lw+t*cw+cw/2)+'" y="'+(sigs.length*rh+13)+'" text-anchor="middle">'+t+'</text>';
    return h+'</svg>';
  };
})(window.ED);

/* ===== Resaltado de sintaxis Verilog y botón de copiar ===== */
(function(ED){
  'use strict';
  var KW='module endmodule input output inout reg wire integer parameter localparam assign always initial begin end if else case casez casex endcase default posedge negedge or and not for while repeat forever function endfunction task endtask'.split(' ');
  ED.hlVerilog=function(src){
    var out='',i=0,s=String(src);
    function esc(t){return t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
    while(i<s.length){
      var r=s.slice(i),m;
      if((m=r.match(/^\/\/[^\n]*/))){out+='<span class="c">'+esc(m[0])+'</span>';}
      else if((m=r.match(/^\/\*[\s\S]*?\*\//))){out+='<span class="c">'+esc(m[0])+'</span>';}
      else if((m=r.match(/^"[^"\n]*"/))){out+='<span class="s">'+esc(m[0])+'</span>';}
      else if((m=r.match(/^\d*'[bdhoBDHO][0-9a-fA-FxXzZ_]+|^\d+(\.\d+)?/))){out+='<span class="n">'+esc(m[0])+'</span>';}
      else if((m=r.match(/^\$[a-zA-Z_]+/))){out+='<span class="d">'+esc(m[0])+'</span>';}
      else if((m=r.match(/^[a-zA-Z_][a-zA-Z0-9_]*/))){out+=KW.indexOf(m[0])>=0?'<span class="k">'+m[0]+'</span>':m[0];}
      else{m=[r.charAt(0)];out+=esc(m[0]);}
      i+=m[0].length;
    }
    return out;
  };
  ED.copyBtn=function(btn,getText){
    btn.addEventListener('click',function(){
      var t=getText();
      function done(ok){btn.textContent=ok?'Copiado':'Selecciona y copia';setTimeout(function(){btn.textContent='Copiar';},1600);}
      try{navigator.clipboard.writeText(t).then(function(){done(true);},function(){done(false);});}catch(e){done(false);}
    });
  };
})(window.ED);

/* ===== Vista doble: circuito ↔ código Verilog ↔ DE1-SoC =====
   spec = {
     title, slides:[[texto,href]], lesson:href, viewBox,
     ins:[{k, sw:n | key:n, label}]   (KEY: activo en bajo, vale 1 sin presionar)
     outs:[{k, led:n} | {k, hex:n}]   (hex: entero de 7 bits, bit i = segmento i, activo en bajo)
     state0, next(inp, prev, st) -> st      (solo circuitos secuenciales)
     evalf(inp, st) -> nets
     variants:[{key,label,names,code,svg(n,names,w,st),note, ...cualquier campo del spec para sobrescribir}]
     order + monitor(t,nets,names)   o   sim(names) -> {log:[...], sigs:[...], cur}
     tb(names), top(names), extra(names) (HTML adicional en la pestaña de la tarjeta)
     hist:[[red, nombre, bus, clase]]  (secuenciales: historial de lo que el usuario hace en la tarjeta)
   }
   En el código, cada línea puede terminar con  //# ref1 ref2  (partes del circuito)  y  //= red  (valor en vivo). */
(function(ED){
  'use strict';
  var $=ED.$,$$=ED.$$;
  var PINS={SW:['AB12','AC12','AF9','AF10','AD11','AD12','AE11','AC9','AD10','AE12'],LEDR:['V16','W16','V17','V18','W17','W19','Y19','W20','W21','Y21'],KEY:['AA14','AA15','W15','Y16'],
    HEX0:['AE26','AE27','AE28','AG27','AF28','AG28','AH28'],HEX1:['AJ29','AH29','AH30','AG30','AF29','AF30','AD27'],CLOCK_50:'AF14'};
  ED.PINS=PINS;
  function parse(code){
    return code.split('\n').map(function(l){
      var refs=[],ann=null,m;
      if((m=l.match(/\s*\/\/=\s*([\w\[\]:.]+)\s*$/))){ann=m[1];l=l.slice(0,m.index);}
      if((m=l.match(/\s*\/\/#\s*([\w\s-]+)$/))){refs=m[1].trim().split(/\s+/);l=l.slice(0,m.index);}
      return {t:l,refs:refs,ann:ann};
    });
  }
  var SEGP=(function(){function hz(x1,x2,y){return x1+','+y+' '+(x1+4)+','+(y-4)+' '+(x2-4)+','+(y-4)+' '+x2+','+y+' '+(x2-4)+','+(y+4)+' '+(x1+4)+','+(y+4);}function vt(x,y1,y2){return x+','+y1+' '+(x+4)+','+(y1+4)+' '+(x+4)+','+(y2-4)+' '+x+','+y2+' '+(x-4)+','+(y2-4)+' '+(x-4)+','+(y1+4);}return [hz(11,49,8),vt(52,11,48),vt(52,52,89),hz(11,49,92),vt(8,52,89),vt(8,11,48),hz(11,49,50)];})();
  ED.seg7=function(v,cls){return '<svg class="hex7 '+(cls||'')+'" viewBox="0 0 60 100" aria-hidden="true"><g transform="skewX(-6) translate(6,0)">'+SEGP.map(function(p,i){return '<polygon class="'+(((v>>i)&1)?'':'on')+'" points="'+p+'"/>';}).join('')+'</g></svg>';};
  ED.dual=function(root,spec){
    var S={v:0,tab:'sim',sel:[],line:null,inp:{},st:null};
    function V(){return spec.variants[S.v];}
    function P(k){var v=V();return v[k]!==undefined?v[k]:spec[k];}
    function reset(){S.inp={};P('ins').forEach(function(i){S.inp[i.k]=i.key!=null?1:(i.init||0);});var s0=P('state0');S.st=s0?JSON.parse(JSON.stringify(s0)):null;S.H=[];snap();}
    function snap(){if(!P('hist'))return;var c={};for(var q in S.inp)c[q]=S.inp[q];S.H.push({i:c,n:P('evalf')(S.inp,S.st)});if(S.H.length>48)S.H.shift();}
    var w=function(v){return v?'w1':'w0';};
    root.classList.add('vd');
    root.innerHTML='<div class="vd-head"><span class="vd-tag">En Verilog</span><h3>'+spec.title+'</h3>'+
      '<div class="vd-links">'+(spec.slides||[]).map(function(s){return '<a href="'+s[1]+'" target="_blank" rel="noopener">PDF · '+s[0]+'</a>';}).join('')+(spec.lesson?'<a href="'+spec.lesson+'">Lección de Verilog →</a>':'')+'</div></div>'+
      (spec.intro?'<p class="vd-intro">'+spec.intro+'</p>':'')+
      (spec.variants.length>1?'<div class="chips vd-var">'+spec.variants.map(function(v,i){return '<button type="button" data-v="'+i+'">'+v.label+'</button>';}).join('')+'</div>':'')+
      '<div class="vd-grid"><div class="vd-circ"><p class="tlabel">Circuito</p><svg class="gatesvg vd-svg" role="img" aria-label="Circuito"></svg><p class="vd-note"></p></div>'+
      '<div class="vd-codecol"><p class="tlabel">Código Verilog · toca una línea</p><div class="vd-code" role="list"></div></div></div>'+
      '<div class="board"><span class="board-name">DE1-SoC</span><div class="board-sw"></div><div class="board-led"></div><p class="board-hint"></p></div><div class="vd-hist" hidden></div>'+
      '<div class="tabs vd-tabs" role="tablist"><button type="button" data-t="sim">Simulación</button><button type="button" data-t="tb">Banco de pruebas</button><button type="button" data-t="board">En la DE1-SoC</button></div><div class="vd-pane"></div>';
    var svg=$('.vd-svg',root),codeEl=$('.vd-code',root);
    function nets(){return P('evalf')(S.inp,S.st);}
    function change(k,val){var prev={};for(var q in S.inp)prev[q]=S.inp[q];S.inp[k]=val;var nx=P('next');if(nx)S.st=nx(S.inp,prev,S.st);snap();}
    function label(names,k){return names[k]||k;}
    function render(){
      var v=V(),n=nets(),names=P('names')||{};
      $$('.vd-var button',root).forEach(function(b){b.setAttribute('aria-pressed',+b.dataset.v===S.v?'true':'false');});
      svg.setAttribute('viewBox',P('viewBox')||'0 0 460 260');
      svg.innerHTML=v.svg(n,names,w,S.st);
      $$('[data-ref]',svg).forEach(function(el){if(S.sel.indexOf(el.getAttribute('data-ref'))>=0)el.classList.add('hl');});
      $('.vd-note',root).innerHTML=v.note||'';
      var lines=parse(v.code);
      codeEl.innerHTML=lines.map(function(l,i){
        var on=S.line!=null?S.line===i:(l.refs.length&&l.refs.some(function(r){return S.sel.indexOf(r)>=0;}));
        var a=l.ann!=null&&n[l.ann]!=null?'<span class="vd-ann">// '+label(names,l.ann)+' = '+n[l.ann]+'</span>':'';
        return '<div class="ln'+(l.refs.length?' link':'')+(on?' on':'')+'" data-i="'+i+'"'+(l.refs.length?' role="listitem" tabindex="0"':'')+'><span class="no">'+(i+1)+'</span><code>'+(ED.hlVerilog(l.t)||' ')+'</code>'+a+'</div>';
      }).join('');
      codeEl._lines=lines;
      $('.board-sw',root).innerHTML=P('ins').map(function(i){
        var on=S.inp[i.k],nm=i.label||label(names,i.k);
        if(i.key!=null)return '<button type="button" class="key" data-key="'+i.k+'" aria-label="KEY['+i.key+'] = '+nm+'"><span class="key-cap"></span><b>KEY['+i.key+']</b><small>'+nm+'</small></button>';
        return '<button type="button" class="sw'+(on?' on':'')+'" data-k="'+i.k+'" aria-pressed="'+(on?'true':'false')+'" aria-label="SW['+i.sw+'] = '+nm+'"><span class="sw-track"><span class="sw-knob"></span></span><b>SW['+i.sw+']</b><small>'+nm+' = '+on+'</small></button>';
      }).join('');
      $('.board-led',root).innerHTML=P('outs').map(function(o){
        var val=n[o.k],nm=o.label||label(names,o.k);
        if(o.hex!=null)return '<div class="hexd">'+ED.seg7(val)+'<b>HEX'+o.hex+'</b><small>'+nm+'</small></div>';
        return '<div class="ledr'+(val?' on':'')+'"><span></span><b>LEDR['+o.led+']</b><small>'+nm+' = '+val+'</small></div>';
      }).join('');
      $('.board-hint',root).innerHTML=P('hint')||'Mueve los interruptores: cambian el circuito, el código y los LED al mismo tiempo.';
      var hb=$('.vd-hist',root),hs=P('hist');hb.hidden=!hs;
      if(hs){var sg=hs.map(function(h){return {name:h[1],bus:!!h[2],cls:h[3]||'',v:S.H.map(function(x){return x.n[h[0]]!==undefined?x.n[h[0]]:x.i[h[0]];})};});
        var lw2=Math.max(40,8*Math.max.apply(null,sg.map(function(x){return x.name.length;}))+14);
        hb.innerHTML='<div class="vd-hist-head"><p class="tlabel">Lo que has hecho en la tarjeta</p><button type="button" class="btn small vd-hclr">Borrar</button></div>'+
          (S.H.length>1?'<div class="wavebox" style="margin-top:0">'+ED.wave(sg,{cell:16,label:lw2})+'</div>':'<p class="vd-note">Mueve un interruptor o presiona un botón: aquí aparece el diagrama de tiempos de tus acciones. Cada clic en un botón es un pulso: baja al presionar y sube al soltar.</p>');}
      renderTab(n,names);
    }
    function renderTab(n,names){
      $$('.vd-tabs button',root).forEach(function(b){b.setAttribute('aria-selected',b.dataset.t===S.tab?'true':'false');});
      var p=$('.vd-pane',root);
      if(S.tab==='sim'){
        var r;
        if(P('sim'))r=P('sim')(names,S.inp);
        else{
          var order=P('order'),N=1<<order.length,sig={},log=[],cur=-1;
          order.concat(P('outs').map(function(o){return o.k;})).forEach(function(k){sig[k]=[];});
          for(var i=0;i<N;i++){var inp={};order.forEach(function(k,j){inp[k]=(i>>(order.length-1-j))&1;});var rr=P('evalf')(inp,null);
            if(order.every(function(k){return inp[k]===S.inp[k];}))cur=i;
            log.push(P('monitor')(i*10,rr,names));
            Object.keys(sig).forEach(function(k){for(var q=0;q<3;q++)sig[k].push(rr[k]);});}
          r={log:log,cur:cur,sigs:Object.keys(sig).map(function(k,ix){return {name:label(names,k),v:sig[k],cls:ix>=order.length?'alt2':''};})};
        }
        var lw=Math.max(40,8*Math.max.apply(null,r.sigs.map(function(s){return s.name.length;}))+14);
        p.innerHTML='<div class="twocol" style="gap:16px;margin-top:12px"><div><p class="tlabel">Consola de ModelSim ($monitor)</p><div class="codes vd-log" style="max-height:340px">'+r.log.map(function(l,i){return '<div'+(i===r.cur?' class="cur"':'')+'>'+l+'</div>';}).join('')+'</div></div><div><p class="tlabel">Diagrama de tiempos</p><div class="wavebox" style="margin-top:0">'+ED.wave(r.sigs,{cell:r.cell||12,label:lw,marks:r.marks})+'</div>'+(r.cur!=null&&r.cur>=0?'<p style="font-size:13px;color:var(--muted);margin-top:6px">Resaltada en la consola: la combinación que tienes en los interruptores.</p>':(r.note?'<p style="font-size:13px;color:var(--muted);margin-top:6px">'+r.note+'</p>':''))+'</div></div>';
      }else if(S.tab==='tb'){
        p.innerHTML='<div class="codewrap"><button type="button" class="copy">Copiar</button><pre class="code">'+ED.hlVerilog(P('tb')(names))+'</pre></div>';
        ED.copyBtn($('.copy',p),function(){return P('tb')(names);});
      }else{
        var pins=[];
        P('ins').forEach(function(i){var nm=i.label||label(names,i.k);if(i.key!=null)pins.push(['KEY['+i.key+']',nm,'PIN_'+PINS.KEY[i.key],'Botón (vale 0 al presionar)']);else pins.push(['SW['+i.sw+']',nm,'PIN_'+PINS.SW[i.sw],'Interruptor']);});
        P('outs').forEach(function(o){var nm=o.label||label(names,o.k);if(o.hex!=null){for(var s=0;s<7;s++)pins.push(['HEX'+o.hex+'['+s+']',nm+' · segmento '+'abcdefg'.charAt(s),'PIN_'+PINS['HEX'+o.hex][s],'Display (activo en bajo)']);}else pins.push(['LEDR['+o.led+']',nm,'PIN_'+PINS.LEDR[o.led],'LED rojo']);});
        (P('extraPins')||[]).forEach(function(x){pins.push(x);});
        var qsf=pins.map(function(r){return 'set_location_assignment '+r[2]+' -to '+r[0];}).join('\n');
        p.innerHTML='<div class="twocol" style="gap:16px;margin-top:12px"><div>'+
          '<p class="tlabel">1 · Módulo de nivel superior</p><p style="font-size:14px;margin-bottom:6px">Conecta tu módulo a los nombres de la tarjeta. Márcalo como <b>Top-Level Entity</b> en Quartus.</p><div class="codewrap"><button type="button" class="copy c1">Copiar</button><pre class="code">'+ED.hlVerilog(P('top')(names))+'</pre></div>'+(P('extra')?P('extra')(names):'')+'</div><div>'+
          '<p class="tlabel">2 · Pines</p><div class="tablewrap" style="max-height:300px;overflow:auto"><table class="tt" style="border:1px solid var(--line)"><thead><tr><th>Señal de la tarjeta</th><th>En tu módulo</th><th>Pin</th><th>Qué es</th></tr></thead><tbody>'+pins.map(function(r){return '<tr><td>'+r[0]+'</td><td>'+r[1]+'</td><td><b>'+r[2]+'</b></td><td class="l" style="font-family:var(--body)">'+r[3]+'</td></tr>';}).join('')+'</tbody></table></div>'+
          '<p style="font-size:14px;margin-top:8px">Asígnalos en <b>Assignments → Pin Planner</b>, o importa el archivo de pines de la DE1-SoC con <b>Assignments → Import Assignments</b>. Estas son las líneas del archivo .qsf:</p><div class="codewrap"><button type="button" class="copy c2">Copiar</button><pre class="code" style="max-height:220px">'+qsf+'</pre></div>'+
          '<p class="tlabel" style="margin-top:12px">3 · Compilar y programar</p><ol style="font-size:14px;margin:4px 0 0;padding-left:20px"><li>Proyecto nuevo con el dispositivo <b>5CSEMA5F31C6</b> (Cyclone V de la DE1-SoC).</li><li><b>Processing → Start Compilation</b>.</li><li><b>Tools → Programmer</b>, hardware <b>DE-SoC</b>, y programa el archivo .sof.</li></ol></div></div>';
        ED.copyBtn($('.c1',p),function(){return P('top')(names);});ED.copyBtn($('.c2',p),function(){return qsf;});
      }
    }
    function select(refs){S.sel=refs;render();}
    root.addEventListener('click',function(e){
      var b;
      if((b=e.target.closest('.vd-var button'))){var nv=+b.dataset.v,keep=spec.variants[nv].state0===undefined&&V().state0===undefined&&spec.variants[nv].ins===undefined&&V().ins===undefined;S.v=nv;S.sel=[];S.line=null;if(!keep)reset();else if(spec.resetOnVariant)reset();render();return;}
      if((b=e.target.closest('.board-sw button.sw'))){change(b.dataset.k,S.inp[b.dataset.k]^1);render();return;}
      if((b=e.target.closest('.board-sw button.key'))){var k=b.dataset.key;change(k,0);change(k,1);b.classList.add('pressed');render();var nb=$('.board-sw button.key[data-key="'+k+'"]',root);if(nb){nb.classList.add('pressed');setTimeout(function(){nb.classList.remove('pressed');},180);}return;}
      if((b=e.target.closest('.vd-hclr'))){S.H=[];snap();render();return;}
      if((b=e.target.closest('.vd-tabs button'))){S.tab=b.dataset.t;renderTab(nets(),P('names')||{});return;}
      if((b=e.target.closest('.ln.link'))){var i=+b.dataset.i,l=codeEl._lines[i];if(S.line===i){S.line=null;select([]);}else{S.line=i;select(l.refs);}return;}
      if((b=e.target.closest('[data-ref]'))&&svg.contains(b)){var r=b.getAttribute('data-ref');S.line=null;select(S.sel.length===1&&S.sel[0]===r?[]:[r]);return;}
    });
    root.addEventListener('keydown',function(e){var b=e.target.closest('.ln.link');if(b&&(e.key==='Enter'||e.key===' ')){e.preventDefault();b.click();}});
    reset();render();
    return {render:render,state:S};
  };

  /* ---------- Ayudantes de dibujo (estilo del sitio) ---------- */
  var G={};
  G.w=function(d,ref,v){return '<path'+(ref?' data-ref="'+ref+'"':'')+' class="'+(v?'w1':'w0')+'" d="'+d+'"/>';};
  G.bus=function(d,ref,v,sx,sy,width){return '<path'+(ref?' data-ref="'+ref+'"':'')+' class="'+(v?'bus1':'bus0')+'" d="'+d+'"/>'+(sx!=null?'<path class="bsl" d="M'+(sx-6)+','+(sy+7)+' L'+(sx+6)+','+(sy-7)+'"/><text class="bwt" x="'+(sx+2)+'" y="'+(sy-10)+'" text-anchor="middle">'+width+'</text>':'');};
  G.and=function(x,cy,h,ref){var r=h/2;return '<path data-ref="'+ref+'" class="gs" d="M'+x+','+(cy-r)+' H'+(x+26)+' A'+r+','+r+' 0 0 1 '+(x+26)+','+(cy+r)+' H'+x+' Z"/>';};
  G.andOut=function(x,h){return x+26+h/2;};
  G.or=function(x,cy,h,ref,xor){var r=h/2,s='<path data-ref="'+ref+'" class="gs" d="M'+x+','+(cy-r)+' Q'+(x+40)+','+(cy-r)+' '+(x+66)+','+cy+' Q'+(x+40)+','+(cy+r)+' '+x+','+(cy+r)+' Q'+(x+16)+','+cy+' '+x+','+(cy-r)+' Z"/>';if(xor)s+='<path data-ref="'+ref+'" class="gs" style="fill:none" d="M'+(x-10)+','+(cy-r)+' Q'+(x+6)+','+cy+' '+(x-10)+','+(cy+r)+'"/>';return s;};
  G.not=function(x,cy,ref){return '<path data-ref="'+ref+'" class="gs" d="M'+x+','+(cy-12)+' L'+(x+26)+','+cy+' L'+x+','+(cy+12)+' Z"/><circle data-ref="'+ref+'" class="bub" cx="'+(x+32)+'" cy="'+cy+'" r="6"/>';};
  G.bub=function(x,cy,ref){return '<circle data-ref="'+ref+'" class="bub" cx="'+x+'" cy="'+cy+'" r="6"/>';};
  G.box=function(x,y,wd,ht,label,ref,sub){return '<rect data-ref="'+ref+'" class="blk" x="'+x+'" y="'+y+'" width="'+wd+'" height="'+ht+'" rx="5"/><text class="bt" x="'+(x+wd/2)+'" y="'+(y+ht/2+(sub?-2:7))+'" text-anchor="middle" data-ref="'+ref+'">'+label+'</text>'+(sub?'<text class="sm" x="'+(x+wd/2)+'" y="'+(y+ht/2+16)+'" text-anchor="middle">'+sub+'</text>':'');};
  G.ff=function(x,y,ref,name,q,opts){opts=opts||{};var h='<rect data-ref="'+ref+'" class="blk" x="'+x+'" y="'+y+'" width="62" height="70" rx="4"/>';
    h+='<text class="sm" x="'+(x+6)+'" y="'+(y+22)+'">'+(opts.d||'D')+'</text><text class="sm" x="'+(x+56)+'" y="'+(y+22)+'" text-anchor="end">Q</text>';
    if(opts.clk!==false)h+='<path class="gsl" d="M'+x+','+(y+48)+' L'+(x+9)+','+(y+54)+' L'+x+','+(y+60)+'"/>'+(opts.neg?'<circle class="bub" cx="'+(x-5)+'" cy="'+(y+54)+'" r="4.5"/>':'');
    h+='<text class="ffn" x="'+(x+31)+'" y="'+(y+42)+'" text-anchor="middle" data-ref="'+ref+'">'+name+'</text>';
    if(q!=null)h+='<text class="ffq" x="'+(x+31)+'" y="'+(y+64)+'" text-anchor="middle">'+q+'</text>';
    return h;};
  G.t=function(x,y,s,cls,ref,anchor){return '<text class="'+(cls||'lb')+'"'+(ref?' data-ref="'+ref+'"':'')+' x="'+x+'" y="'+y+'"'+(anchor?' text-anchor="'+anchor+'"':'')+'>'+s+'</text>';};
  G.dot=function(x,y,v){return '<circle class="jd'+(v?' v1':'')+'" cx="'+x+'" cy="'+y+'" r="4"/>';};
  ED.G=G;
  /* Simulación en el tiempo de un circuito secuencial (lo que haría ModelSim con el banco de pruebas)
     o={T, res, clk:{k,half}, init:{}, ev:[[t,{k:v}]], state0, next, evalf, mon(inp,n)->texto, sigs:[[red,nombre,bus,clase]], cell, note} */
  ED.seqSim=function(o){
    var inp={},q,st=JSON.parse(JSON.stringify(o.state0)),log=[],last=null,V={},marks=[];
    for(q in o.init)inp[q]=o.init[q];if(o.clk)inp[o.clk.k]=0;
    o.sigs.forEach(function(s){V[s[0]]=[];});
    for(var t=0,c=0;t<o.T;t+=o.res,c++){
      var prev={};for(q in inp)prev[q]=inp[q];
      o.ev.forEach(function(e){if(e[0]===t)for(var k in e[1])inp[k]=e[1][k];});
      if(o.clk&&t>0&&t%o.clk.half===0){inp[o.clk.k]^=1;var up=inp[o.clk.k];if(o.clk.neg?!up:up)marks.push(c);}
      st=o.next(inp,prev,st);
      var n=o.evalf(inp,st),line=o.mon(inp,n);
      if(line!==last){log.push('t='+t+' '+line);last=line;}
      o.sigs.forEach(function(s){V[s[0]].push(n[s[0]]!==undefined?n[s[0]]:inp[s[0]]);});
    }
    return {log:log,cur:-1,cell:o.cell||10,marks:marks,note:o.note,sigs:o.sigs.map(function(s){return {name:s[1],bus:!!s[2],cls:s[3]||'',v:V[s[0]]};})};
  };
  function bstr(v,w){var s=(v>>>0).toString(2);while(s.length<w)s='0'+s;return s;}
  ED.bstr=bstr;
})(window.ED);

/* ===== Generadores de banco de pruebas y nivel superior ===== */
(function(ED){
  'use strict';
  function decl(kind,list){return list.map(function(x){return '  '+kind+(x[1]>1?' ['+(x[1]-1)+':0]':'')+' '+x[0]+';';}).join('\n');}
  /* o = {mod, ins:[[nombre,bits]], outs:[[nombre,bits]], fmt:'%b'} */
  ED.tbComb=function(o){
    var ins=o.ins,outs=o.outs,all=ins.concat(outs),nb=ins.reduce(function(a,x){return a+x[1];},0),N=1<<nb;
    var conn=all.map(function(x){return '.'+x[0]+'('+x[0]+')';}).join(', ');
    var fmt=all.map(function(x){return x[0]+'='+(x[2]||'%b');}).join(' ');
    return '`timescale 1ns / 1ns\nmodule '+o.mod+'_TB;\n'+decl('reg ',ins).replace(/reg  /g,'reg ')+'   // entradas: reg\n'+decl('wire',outs)+'   // salidas: wire\n  integer i;\n\n  '+o.mod+' UUT ('+conn+');\n\n  initial\n    $monitor("t=%0t '+fmt+'", $time, '+all.map(function(x){return x[0];}).join(', ')+');\n\n  initial begin\n    for (i = 0; i < '+N+'; i = i + 1) begin\n      {'+ins.map(function(x){return x[0];}).join(', ')+'} = i;   // todas las combinaciones\n      #10;\n    end\n    $finish;\n  end\nendmodule';
  };
  /* o = {mod, params, conns:[[puerto, señal]], sw:bool, key:bool, led:nUsados, hex:[0], clk50:bool} */
  ED.topBoard=function(o){
    var ports=[];
    if(o.clk50)ports.push('  input        CLOCK_50');
    if(o.sw!==false)ports.push('  input  [9:0] SW');
    if(o.key)ports.push('  input  [3:0] KEY');
    ports.push('  output [9:0] LEDR');
    (o.hex||[]).forEach(function(h){ports.push('  output [6:0] HEX'+h);});
    var s='// Nivel superior para la DE1-SoC\nmodule '+o.mod+'_DE1SoC(\n'+ports.join(',\n')+'\n);\n';
    if(o.pre)s+=o.pre+'\n';
    s+='  '+o.mod+(o.params?' #('+o.params+')':'')+' U0 ('+o.conns.map(function(c){return '.'+c[0]+'('+c[1]+')';}).join(', ')+');\n';
    if(o.led!=null&&o.led<10)s+='  assign LEDR[9:'+o.led+'] = '+(10-o.led)+"'b0;   // LED sin usar, apagados\n";
    if(o.post)s+=o.post+'\n';
    return s+'endmodule';
  };
  ED.mon=function(keys){return function(t,r,names){return 't='+t+' '+keys.map(function(k){return (names[k]||k)+'='+r[k];}).join(' ');};};
})(window.ED);
