var ca={exports:{}},Go={};/**
 * @license React
 * react-jsx-runtime.production.js
 *
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */var Ua;function mn(){if(Ua)return Go;Ua=1;var o=Symbol.for("react.transitional.element"),e=Symbol.for("react.fragment");function u(f,l,d){var g=null;if(d!==void 0&&(g=""+d),l.key!==void 0&&(g=""+l.key),"key"in l){d={};for(var v in l)v!=="key"&&(d[v]=l[v])}else d=l;return l=d.ref,{$$typeof:o,type:f,key:g,ref:l!==void 0?l:null,props:d}}return Go.Fragment=e,Go.jsx=u,Go.jsxs=u,Go}var $a;function gn(){return $a||($a=1,ca.exports=mn()),ca.exports}var Xe=gn(),ua={exports:{}},Z={};/**
 * @license React
 * react.production.js
 *
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */var Xa;function xn(){if(Xa)return Z;Xa=1;var o=Symbol.for("react.transitional.element"),e=Symbol.for("react.portal"),u=Symbol.for("react.fragment"),f=Symbol.for("react.strict_mode"),l=Symbol.for("react.profiler"),d=Symbol.for("react.consumer"),g=Symbol.for("react.context"),v=Symbol.for("react.forward_ref"),C=Symbol.for("react.suspense"),T=Symbol.for("react.memo"),p=Symbol.for("react.lazy"),y=Symbol.for("react.activity"),B=Symbol.for("react.view_transition"),N=Symbol.iterator;function G(s){return s===null||typeof s!="object"?null:(s=N&&s[N]||s["@@iterator"],typeof s=="function"?s:null)}var te={isMounted:function(){return!1},enqueueForceUpdate:function(){},enqueueReplaceState:function(){},enqueueSetState:function(){}},he=Object.assign,we={};function k(s,w,P){this.props=s,this.context=w,this.refs=we,this.updater=P||te}k.prototype.isReactComponent={},k.prototype.setState=function(s,w){if(typeof s!="object"&&typeof s!="function"&&s!=null)throw Error("takes an object of state variables to update or a function which returns an object of state variables.");this.updater.enqueueSetState(this,s,w,"setState")},k.prototype.forceUpdate=function(s){this.updater.enqueueForceUpdate(this,s,"forceUpdate")};function W(){}W.prototype=k.prototype;function Te(s,w,P){this.props=s,this.context=w,this.refs=we,this.updater=P||te}var x=Te.prototype=new W;x.constructor=Te,he(x,k.prototype),x.isPureReactComponent=!0;var fe=Array.isArray;function ve(){}var V={H:null,A:null,T:null,S:null},pe=Object.prototype.hasOwnProperty;function Ce(s,w,P){var z=P.ref;return{$$typeof:o,type:s,key:w,ref:z!==void 0?z:null,props:P}}function Ne(s,w){return Ce(s.type,w,s.props)}function j(s){return typeof s=="object"&&s!==null&&s.$$typeof===o}function F(s){var w={"=":"=0",":":"=2"};return"$"+s.replace(/[=:]/g,function(P){return w[P]})}var J=/\/+/g;function Q(s,w){return typeof s=="object"&&s!==null&&s.key!=null?F(""+s.key):w.toString(36)}function Qe(s){switch(s.status){case"fulfilled":return s.value;case"rejected":throw s.reason;default:switch(typeof s.status=="string"?s.then(ve,ve):(s.status="pending",s.then(function(w){s.status==="pending"&&(s.status="fulfilled",s.value=w)},function(w){s.status==="pending"&&(s.status="rejected",s.reason=w)})),s.status){case"fulfilled":return s.value;case"rejected":throw s.reason}}throw s}function U(s,w,P,z,H){var ne=typeof s;(ne==="undefined"||ne==="boolean")&&(s=null);var ie=!1;if(s===null)ie=!0;else switch(ne){case"bigint":case"string":case"number":ie=!0;break;case"object":switch(s.$$typeof){case o:case e:ie=!0;break;case p:return ie=s._init,U(ie(s._payload),w,P,z,H)}}if(ie)return H=H(s),ie=z===""?"."+Q(s,0):z,fe(H)?(P="",ie!=null&&(P=ie.replace(J,"$&/")+"/"),U(H,w,P,"",function(At){return At})):H!=null&&(j(H)&&(H=Ne(H,P+(H.key==null||s&&s.key===H.key?"":(""+H.key).replace(J,"$&/")+"/")+ie)),w.push(H)),1;ie=0;var $e=z===""?".":z+":";if(fe(s))for(var K=0;K<s.length;K++)z=s[K],ne=$e+Q(z,K),ie+=U(z,w,P,ne,H);else if(K=G(s),typeof K=="function")for(s=K.call(s),K=0;!(z=s.next()).done;)z=z.value,ne=$e+Q(z,K++),ie+=U(z,w,P,ne,H);else if(ne==="object"){if(typeof s.then=="function")return U(Qe(s),w,P,z,H);throw w=String(s),Error("Objects are not valid as a React child (found: "+(w==="[object Object]"?"object with keys {"+Object.keys(s).join(", ")+"}":w)+"). If you meant to render a collection of children, use an array instead.")}return ie}function $(s,w,P){if(s==null)return s;var z=[],H=0;return U(s,z,"","",function(ne){return w.call(P,ne,H++)}),z}function Ie(s){if(s._status===-1){var w=s._result,P=w();P.then(function(z){(s._status===0||s._status===-1)&&(s._status=1,s._result=z,P.status===void 0&&(P.status="fulfilled",P.value=z))},function(z){(s._status===0||s._status===-1)&&(s._status=2,s._result=z,P.status===void 0&&(P.status="rejected",P.reason=z))}),s._status===-1&&(s._status=0,s._result=P)}if(s._status===1)return s._result.default;throw s._result}var je=typeof reportError=="function"?reportError:function(s){if(typeof window=="object"&&typeof window.ErrorEvent=="function"){var w=new window.ErrorEvent("error",{bubbles:!0,cancelable:!0,message:typeof s=="object"&&s!==null&&typeof s.message=="string"?String(s.message):String(s),error:s});if(!window.dispatchEvent(w))return}else if(typeof process=="object"&&typeof process.emit=="function"){process.emit("uncaughtException",s);return}console.error(s)};function gt(s){var w=V.T,P={};P.types=w!==null?w.types:null,V.T=P;try{var z=s(),H=V.S;H!==null&&H(P,z),typeof z=="object"&&z!==null&&typeof z.then=="function"&&z.then(ve,je)}catch(ne){je(ne)}finally{w!==null&&P.types!==null&&(w.types=P.types),V.T=w}}function me(s){var w=V.T;if(w!==null){var P=w.types;P===null?w.types=[s]:P.indexOf(s)===-1&&P.push(s)}else gt(me.bind(null,s))}var xt={map:$,forEach:function(s,w,P){$(s,function(){w.apply(this,arguments)},P)},count:function(s){var w=0;return $(s,function(){w++}),w},toArray:function(s){return $(s,function(w){return w})||[]},only:function(s){if(!j(s))throw Error("React.Children.only expected to receive a single React element child.");return s}};return Z.Activity=y,Z.Children=xt,Z.Component=k,Z.Fragment=u,Z.Profiler=l,Z.PureComponent=Te,Z.StrictMode=f,Z.Suspense=C,Z.ViewTransition=B,Z.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE=V,Z.__COMPILER_RUNTIME={__proto__:null,c:function(s){return V.H.useMemoCache(s)}},Z.addTransitionType=me,Z.cache=function(s){return function(){return s.apply(null,arguments)}},Z.cacheSignal=function(){return null},Z.cloneElement=function(s,w,P){if(s==null)throw Error("The argument must be a React element, but you passed "+s+".");var z=he({},s.props),H=s.key;if(w!=null)for(ne in w.key!==void 0&&(H=""+w.key),w)!pe.call(w,ne)||ne==="key"||ne==="__self"||ne==="__source"||ne==="ref"&&w.ref===void 0||(z[ne]=w[ne]);var ne=arguments.length-2;if(ne===1)z.children=P;else if(1<ne){for(var ie=Array(ne),$e=0;$e<ne;$e++)ie[$e]=arguments[$e+2];z.children=ie}return Ce(s.type,H,z)},Z.createContext=function(s){return s={$$typeof:g,_currentValue:s,_currentValue2:s,_threadCount:0,Provider:null,Consumer:null},s.Provider=s,s.Consumer={$$typeof:d,_context:s},s},Z.createElement=function(s,w,P){var z,H={},ne=null;if(w!=null)for(z in w.key!==void 0&&(ne=""+w.key),w)pe.call(w,z)&&z!=="key"&&z!=="__self"&&z!=="__source"&&(H[z]=w[z]);var ie=arguments.length-2;if(ie===1)H.children=P;else if(1<ie){for(var $e=Array(ie),K=0;K<ie;K++)$e[K]=arguments[K+2];H.children=$e}if(s&&s.defaultProps)for(z in ie=s.defaultProps,ie)H[z]===void 0&&(H[z]=ie[z]);return Ce(s,ne,H)},Z.createRef=function(){return{current:null}},Z.forwardRef=function(s){return{$$typeof:v,render:s}},Z.isValidElement=j,Z.lazy=function(s){return{$$typeof:p,_payload:{_status:-1,_result:s},_init:Ie}},Z.memo=function(s,w){return{$$typeof:T,type:s,compare:w===void 0?null:w}},Z.startTransition=gt,Z.unstable_useCacheRefresh=function(){return V.H.useCacheRefresh()},Z.use=function(s){return V.H.use(s)},Z.useActionState=function(s,w,P){return V.H.useActionState(s,w,P)},Z.useCallback=function(s,w){return V.H.useCallback(s,w)},Z.useContext=function(s){return V.H.useContext(s)},Z.useDebugValue=function(){},Z.useDeferredValue=function(s,w){return V.H.useDeferredValue(s,w)},Z.useEffect=function(s,w){return V.H.useEffect(s,w)},Z.useEffectEvent=function(s){return V.H.useEffectEvent(s)},Z.useId=function(){return V.H.useId()},Z.useImperativeHandle=function(s,w,P){return V.H.useImperativeHandle(s,w,P)},Z.useInsertionEffect=function(s,w){return V.H.useInsertionEffect(s,w)},Z.useLayoutEffect=function(s,w){return V.H.useLayoutEffect(s,w)},Z.useMemo=function(s,w){return V.H.useMemo(s,w)},Z.useOptimistic=function(s,w){return V.H.useOptimistic(s,w)},Z.useReducer=function(s,w,P){return V.H.useReducer(s,w,P)},Z.useRef=function(s){return V.H.useRef(s)},Z.useState=function(s){return V.H.useState(s)},Z.useSyncExternalStore=function(s,w,P){return V.H.useSyncExternalStore(s,w,P)},Z.useTransition=function(){return V.H.useTransition()},Z.version="19.3.1",Z}var Wa;function wn(){return Wa||(Wa=1,ua.exports=xn()),ua.exports}var He=wn();const vn=["TopLeft","TopRight","BottomRight","BottomLeft"];function bn(o,e,u){const f=o.borderRadius;if(f&&!f.includes("%")&&!f.includes(" ")&&!f.includes("/"))return Math.min(parseFloat(f)||0,e/2,u/2);const l=o.borderTopLeftRadius;return!l.includes("%")&&!l.includes(" ")&&l===o.borderTopRightRadius&&l===o.borderBottomRightRadius&&l===o.borderBottomLeftRadius?Math.min(parseFloat(l)||0,e/2,u/2):vn.map(d=>{const[g="0",v=g]=o[`border${d}Radius`].split(" ");return{x:Math.max(0,mo(g,e)),y:Math.max(0,mo(v,u))}})}const rn=o=>typeof o=="number"?o>0:o.some(e=>e.x>0&&e.y>0),yn=(o,e)=>typeof o=="number"?Math.max(0,o-e):o.map(u=>({x:Math.max(0,u.x-e),y:Math.max(0,u.y-e)})),Vo=o=>!!o&&o!=="transparent"&&!/rgba\(.*,\s*0\)$/.test(o)&&!/\/\s*0\)$/.test(o);function jt(o,e){const u=[];let f=0,l=0;for(let d=0;d<o.length;d++){const g=o[d];g==="("?f++:g===")"?f--:g===e&&f===0&&(u.push(o.slice(l,d)),l=d+1)}return u.push(o.slice(l)),u.map(d=>d.trim()).filter(Boolean)}const mo=(o,e)=>o.endsWith("%")?e*parseFloat(o)/100:parseFloat(o)||0;function Ro(o,e){if(!o)return e/2;const u=/^calc\(([-\d.]+)% ([+-]) ([\d.]+)px\)$/.exec(o);return u?e*Number(u[1])/100+(u[2]==="-"?-1:1)*Number(u[3]):/^-?[\d.]/.test(o)?mo(o,e):o==="left"||o==="top"?0:o==="right"||o==="bottom"?e:e/2}function ya(o,e,u){let[f,l,d,g]=jt(o," ");return g?[f==="right"?e-Ro(l,e):Ro(l,e),d==="bottom"?u-Ro(g,u):Ro(g,u)]:((f==="top"||f==="bottom"||l==="left"||l==="right")&&([f,l]=[l,f]),[Ro(f,e),Ro(l,u)])}const Ga=new WeakMap;function Bo(o,e=""){const u=Ga.get(o);if(u&&u.key===e)return u.ok;let f=!1;try{const l=document.createElement("canvas");l.width=l.height=1;const d=l.getContext("2d",{willReadFrequently:!0});d&&(d.drawImage(o,0,0,1,1),d.getImageData(0,0,1,1),f=!0)}catch{}return Ga.set(o,{key:e,ok:f}),f}const ha=new WeakMap;function Ma(o,e){if(o.complete)return o.naturalWidth>0;if(!e)return!1;let u=ha.get(o);if(!u){const f=u=new Set;ha.set(o,f),o.addEventListener("load",()=>{ha.delete(o),f.forEach(l=>l())},{once:!0})}return u.add(e),!1}const Mn=o=>{try{const e=new URL(o,location.href);return e.protocol==="data:"||e.protocol==="blob:"||e.origin===location.origin}catch{return!1}},aa=new Map;function ln(o){let e=aa.get(o);return e||(aa.size>200&&aa.clear(),e=new Image,Mn(o)||(e.crossOrigin="anonymous"),e.decoding="async",e.src=o,aa.set(o,e)),e}function Ha(o,e,u,f,l,d,g){const v=g.objectFit;let C=l.w,T=l.h;if(v!=="fill"){const N=Math.min(l.w/u,l.h/f),G=v==="cover"?Math.max(l.w/u,l.h/f):v==="none"?1:v==="scale-down"?Math.min(1,N):N;C=u*G,T=f*G}const[p,y]=ya(g.objectPosition,l.w-C,l.h-T),B=rn(d)||C>l.w+.5||T>l.h+.5;B&&(o.save(),o.beginPath(),o.roundRect(l.x,l.y,l.w,l.h,d),o.clip()),o.drawImage(e,l.x+p,l.y+y,C,T),B&&o.restore()}const ja=new WeakMap;let Ya=!1;function En(o,e,u,f,l,d){if(Ya)return;const g=`${u}|${d}|${Math.round(f.w)}x${Math.round(f.h)}`;let v=ja.get(e);if(!v||v.key!==g){const C=e.cloneNode(!0),T=[e,...e.querySelectorAll("*")],p=[C,...C.querySelectorAll("*")];T.forEach((B,N)=>{const G=getComputedStyle(B),te=p[N];te.removeAttribute("class"),te.style.fill=G.fill,te.style.stroke=G.stroke,te.style.animation="none"}),C.setAttribute("xmlns","http://www.w3.org/2000/svg"),C.setAttribute("width",String(f.w)),C.setAttribute("height",String(f.h)),C.style.color=u;const y=new Image;y.src=`data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(C))}`,v={key:g,image:y},ja.set(e,v)}Ma(v.image,l)&&(Bo(v.image)?o.drawImage(v.image,f.x,f.y,f.w,f.h):Ya=!0)}function qa(o,e){const u=[];for(const f of o){const l=jt(f," "),d=[];for(;l.length&&/^-?[\d.]+(%|px)$/.test(l[l.length-1]);)d.unshift(l.pop());if(!l.length)continue;const g=l.join(" ").replace(/currentcolor/gi,e);d.length||u.push({color:g,at:null,px:!1});for(const v of d)u.push({color:g,at:parseFloat(v),px:v.endsWith("px")})}return u.length>1?u:null}function cn(o,e){var G;const u=/^url\((['"]?)(.*)\1\)$/.exec(o);if(u)return{kind:"url",src:u[2]};const f=/^(repeating-)?(linear|radial)-gradient\(([\s\S]*)\)$/.exec(o);if(!f)return null;const l=!!f[1],d=jt(f[3],","),g=d[0]??"",v=g.replace(/\bin\s+[\w-]+(\s+\w+\s+hue)?/i,"").trim(),C=v===""&&g!=="";if(f[2]==="linear"){let te=Math.PI,he="",we=C;if(/^to\s/.test(v)){const W=/top/.test(v)?"t":/bottom/.test(v)?"b":"",Te=/left/.test(v)?"l":/right/.test(v)?"r":"";W&&Te?he=W+Te:te={t:0,r:Math.PI/2,b:Math.PI,l:Math.PI*1.5}[W||Te]??Math.PI,we=!0}else if(/^-?[\d.]+(deg|grad|rad|turn)$/.test(v)){const W=parseFloat(v);te=v.endsWith("turn")?W*Math.PI*2:v.endsWith("grad")?W*Math.PI/200:v.endsWith("rad")?W:W*Math.PI/180,we=!0}const k=qa(we?d.slice(1):d,e);return k&&{kind:"linear",repeating:l,stops:k,angle:te,corner:he}}const T=C||/^(circle|ellipse|closest-|farthest-|at\s|-?[\d.]+(px|%))/.test(v),[p="",y="center"]=T?v.split(/\s*\bat\s+/):[],B=p.match(/-?[\d.]+(px|%)/g)??[],N=qa(T?d.slice(1):d,e);return N&&{kind:"radial",repeating:l,stops:N,circle:/circle/.test(p)||B.length===1,extent:((G=/(closest|farthest)-(side|corner)/.exec(p))==null?void 0:G[0])??"farthest-corner",size:B,at:y}}const na=new Map;function Sn(o){const e=o.backgroundImage,u=/currentcolor/i.test(e)?`${e}|${o.color}`:e;let f=na.get(u);return f||(na.size>300&&na.clear(),f=jt(e,",").map(l=>cn(l,o.color)),na.set(u,f)),f}function Va(o){const e=/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/.exec(o);if(e)return`rgba(${e[1]}, ${e[2]}, ${e[3]}, 0)`;const u=/^([a-z-]+\([^/)]+?)\s*(\/[^)]*)?\)$/.exec(o);return u?`${u[1]} / 0)`:o}function Ja(o,e,u,f=1){const l=o.map(p=>p.at===null?null:p.px?p.at/Math.max(e,1e-6):p.at/100);l[0]===null&&(l[0]=0),l[l.length-1]===null&&(l[l.length-1]=1);for(let p=1;p<l.length;p++){if(l[p]===null){let y=p;for(;l[y]===null;)y++;const B=l[p-1],N=Math.max(l[y],B);for(let G=p;G<y;G++)l[G]=B+(N-B)*(G-p+1)/(y-p+1)}l[p]=Math.max(l[p],l[p-1])}let d=[];o.forEach((p,y)=>{const B=l[y],N=o[y-1],G=o[y+1],te=!Vo(p.color),he=te&&!!N&&Vo(N.color),we=te&&!!G&&Vo(G.color);he&&d.push([B,Va(N.color)]),we&&d.push([B,Va(G.color)]),!he&&!we&&d.push([B,p.color])});let g=d[0][0],v=d[d.length-1][0];const C=v-g;if(u&&C>1e-4){const p=Math.floor(-g/C),y=Math.ceil((f-g)/C)-p;if(y>200)return null;const B=d;d=[];for(let N=p;N<p+y;N++)for(const[G,te]of B)d.push([G+N*C,te]);g+=p*C,v=g+y*C}const T=Math.max(v-g,.02/Math.max(e,1e-6));return{from:g,to:g+T,stops:d.map(([p,y])=>[Math.min(1,Math.max(0,(p-g)/T)),y])}}function un(o,e,u,f){if(e.kind==="linear"){let G=e.angle;if(e.corner){const fe=Math.atan2(f,u);G={tr:fe,br:Math.PI-fe,bl:Math.PI+fe,tl:-fe}[e.corner]??fe}const te=Math.sin(G),he=Math.cos(G),we=Math.abs(u*te)+Math.abs(f*he),k=Ja(e.stops,we,e.repeating);if(!k)return;const W=fe=>u/2+te*we*(fe-.5),Te=fe=>f/2-he*we*(fe-.5),x=o.createLinearGradient(W(k.from),Te(k.from),W(k.to),Te(k.to));for(const[fe,ve]of k.stops)x.addColorStop(fe,ve);o.fillStyle=x,o.fillRect(0,0,u,f);return}const[l,d]=ya(e.at,u,f),g=[Math.abs(l),Math.abs(u-l)],v=[Math.abs(d),Math.abs(f-d)],C=e.extent.startsWith("closest")?Math.min:Math.max;let T=C(...g),p=C(...v);if(e.size.length?(T=mo(e.size[0],u),p=e.size[1]?mo(e.size[1],f):T):e.circle?T=p=e.extent.endsWith("corner")?Math.hypot(T,p):C(T,p):e.extent.endsWith("corner")&&(T*=Math.SQRT2,p*=Math.SQRT2),T<.01||p<.01)return;const y=Ja(e.stops,T,e.repeating,Math.hypot(Math.max(...g)/T,Math.max(...v)/p));if(!y)return;const B=Math.max(0,T*y.from),N=o.createRadialGradient(0,0,B,0,0,Math.max(T*y.to,B+.001));for(const[G,te]of y.stops)N.addColorStop(G,te);o.save(),o.translate(l,d),o.scale(1,p/T),o.fillStyle=N,o.fillRect(-l,-d*T/p,u,f*T/p),o.restore()}function Tn(o,e,u,f,l){const d=Sn(e),g=jt(e.backgroundSize,","),v=jt(e.backgroundPosition,","),C=jt(e.backgroundRepeat,",");for(let T=d.length-1;T>=0;T--){const p=d[T];if(!p)continue;let y=null,B=u.w,N=u.h;if(p.kind==="url"){if(y=ln(p.src),!Ma(y,l)||!Bo(y))continue;B=y.naturalWidth,N=y.naturalHeight}const G=g[T%g.length]??"auto";if(G==="cover"||G==="contain"){const j=(G==="cover"?Math.max:Math.min)(u.w/B,u.h/N);B*=j,N*=j}else{const[j="auto",F="auto"]=jt(G," "),J=B/N;j!=="auto"&&(B=mo(j,u.w)),F!=="auto"&&(N=mo(F,u.h)),y&&j!=="auto"&&F==="auto"&&(N=B/J),y&&j==="auto"&&F!=="auto"&&(B=N*J)}if(!(B>=.5&&N>=.5))continue;const[te,he]=ya(v[T%v.length]??"0% 0%",u.w-B,u.h-N),we=C[T%C.length]??"repeat",[k,W=k]=we.split(" "),Te=we!=="repeat-y"&&k!=="no-repeat",x=we!=="repeat-x"&&W!=="no-repeat",fe=u.x+te,ve=u.y+he,V=Te?Math.floor((f.x-fe)/B):0,pe=Te?Math.floor((f.x+f.w-fe-.01)/B):0,Ce=x?Math.floor((f.y-ve)/N):0,Ne=x?Math.floor((f.y+f.h-ve-.01)/N):0;if(!((pe-V+1)*(Ne-Ce+1)>400))try{for(let j=Ce;j<=Ne;j++)for(let F=V;F<=pe;F++)o.save(),o.translate(fe+F*B,ve+j*N),y?o.drawImage(y,0,0,B,N):un(o,p,B,N),o.restore()}catch{o.restore()}}}function Rn(o,e,u,f,l,d,g,v){const C=e.textContent??"";let T=C.replace(/\s+/g," ").trim();if(!T)return;v.selectNodeContents(e);const p=[...v.getClientRects()].filter(W=>W.width>.5);if(!p.some(g))return;const y=u.textTransform;y==="uppercase"?T=T.toLocaleUpperCase(d):y==="lowercase"?T=T.toLocaleLowerCase(d):y==="capitalize"&&(T=T.replace(/(^|\s)(\S)/g,(W,Te,x)=>Te+x.toUpperCase()));const B=u.direction==="rtl";o.font=`${u.fontStyle} ${u.fontWeight} ${u.fontSize} ${u.fontFamily}`,"letterSpacing"in o&&(o.letterSpacing=u.letterSpacing==="normal"?"0px":u.letterSpacing),o.direction=B?"rtl":"ltr",o.textAlign="left",o.fillStyle=u.color,o.textBaseline="alphabetic";const N=o.measureText("Hgİş"),G=N.fontBoundingBoxAscent,te=N.fontBoundingBoxDescent,he=o.measureText(" ").width,we=T.split(" ");let k=0;p.forEach((W,Te)=>{let x="";if(Te===p.length-1)x=we.slice(k).join(" ");else for(;k<we.length;){const V=x?`${x} ${we[k]}`:we[k];if(x&&o.measureText(V).width>W.width+1)break;x=V,k++}if(!x||!g(W))return;const fe=Te===0&&!B&&/^\s/.test(C)&&W.width-o.measureText(x).width>he*.5?he:0,ve=W.top-l+(W.height-(G+te))/2+G;o.fillText(x,W.left-f+fe,ve)})}let Ht;function kn(o,e,u,f){const l=o.getTransform(),d=l.a,g=l.d,v=Math.max(0,Math.floor(e.x*d+l.e)),C=Math.max(0,Math.floor(e.y*g+l.f)),T=Math.min(o.canvas.width,Math.ceil((e.x+e.w)*d+l.e))-v,p=Math.min(o.canvas.height,Math.ceil((e.y+e.h)*g+l.f))-C;if(T<1||p<1)return;const y=Math.ceil(f*d*3);Ht??(Ht=document.createElement("canvas")),Ht.width=T+2*y,Ht.height=p+2*y;const B=Ht.getContext("2d");B&&(B.imageSmoothingEnabled=!1,B.drawImage(o.canvas,v,C,T,p,y,y,T,p),B.drawImage(Ht,y,y,1,p,0,y,y,p),B.drawImage(Ht,y+T-1,y,1,p,y+T,y,y,p),B.drawImage(Ht,0,y,T+2*y,1,0,0,T+2*y,y),B.drawImage(Ht,0,y+p-1,T+2*y,1,0,y+p,T+2*y,y),o.save(),o.beginPath(),o.roundRect(e.x,e.y,e.w,e.h,u),o.clip(),o.setTransform(1,0,0,1,0,0),o.globalAlpha=1,o.clearRect(v,C,T,p),o.filter=`blur(${f*d}px)`,o.drawImage(Ht,v-y,C-y),o.restore())}function Cn(o,e){const u=o.maskImage||o.webkitMaskImage;if(!u||u==="none"||!u.includes("gradient(")||jt(u,",").length!==1)return null;const f=o.maskSize||"auto",l=o.maskPosition||"0% 0%";if(f!=="auto"&&f!=="auto auto"||!/^(0%|0px) (0%|0px)$/.test(l))return null;const g=/gradient\(\s*(to\s+(left|right)\s*,|(90|270|-90)deg)/.test(u)?e.w:e.h,v=u.replace(/calc\(\s*(-?[\d.]+)%\s*([+-])\s*([\d.]+)px\s*\)/g,(T,p,y,B)=>`${g*Number(p)/100+(y==="-"?-1:1)*Number(B)}px`);if(v.includes("calc("))return null;const C=cn(v,o.color);return C&&C.kind!=="url"?C:null}const da=[];let Ho=0;function Bn(o,e,u,f){const l=o.getTransform(),d=Math.max(0,Math.floor(e.x*l.a+l.e)),g=Math.max(0,Math.floor(e.y*l.d+l.f)),v=Math.min(o.canvas.width,Math.ceil((e.x+e.w)*l.a+l.e))-d,C=Math.min(o.canvas.height,Math.ceil((e.y+e.h)*l.d+l.f))-g;if(v<1||C<1)return;const T=da[Ho]??(da[Ho]=[document.createElement("canvas"),document.createElement("canvas")]),p=T.map(N=>(N.width=v,N.height=C,N.getContext("2d"))),[y,B]=p;if(!y||!B)return void f();y.drawImage(o.canvas,d,g,v,C,0,0,v,C),o.save(),o.beginPath(),o.rect(e.x,e.y,e.w,e.h),o.clip(),Ho++;try{f()}finally{Ho--,o.restore()}B.drawImage(o.canvas,d,g,v,C,0,0,v,C);try{for(const[N,G]of[[y,"destination-out"],[B,"destination-in"]])N.globalCompositeOperation=G,N.setTransform(l.a,0,0,l.d,l.e-d+e.x*l.a,l.f-g+e.y*l.d),un(N,u,e.w,e.h),N.setTransform(1,0,0,1,0,0),N.globalCompositeOperation="source-over"}catch{return}o.save(),o.setTransform(1,0,0,1,0,0),o.globalAlpha=1,o.filter="none",o.clearRect(d,g,v,C),o.drawImage(T[0],d,g),o.globalCompositeOperation="lighter",o.drawImage(T[1],d,g),o.restore()}function An(o,e){const u=o.position!=="static",f=(u||e)&&o.zIndex!=="auto"&&parseInt(o.zIndex,10)||0;return f?[f<0?0:3,f]:[u||o.opacity!=="1"||o.transform!=="none"||o.filter!=="none"||o.isolation==="isolate"||(o.backdropFilter||"none")!=="none"?2:1,0]}function Ln(o,e){if(!o||o==="none")return null;const u=/^path\((?:[a-z-]+\s*,\s*)?["'](.*)["']\)$/s.exec(o);if(u){const te=new Path2D;return te.addPath(new Path2D(u[1]),new DOMMatrix().translate(e.x,e.y)),te}const f=/^inset\((.*)\)$/s.exec(o);if(!f)return null;const[l,d=""]=f[1].split(/\s+round\s+/),g=(te,he)=>te.endsWith("%")?parseFloat(te)/100*he:parseFloat(te)||0,v=l.trim().split(/\s+/),C=g(v[0],e.h),T=g(v[1]??v[0],e.w),p=g(v[2]??v[0],e.h),y=g(v[3]??v[1]??v[0],e.w),B=Math.max(0,e.w-y-T),N=Math.max(0,e.h-C-p),G=new Path2D;return G.roundRect(e.x+y,e.y+C,B,N,Math.min(d?g(d.trim().split(/\s+/)[0],Math.min(B,N)):0,B/2,N/2)),G}const Fn=["Top","Right","Bottom","Left"],ko=(o,e)=>[2*o[0]-e[0],2*o[1]-e[1]],Ka=o=>o.width<=0||o.height<=0||o.width<=1&&o.height<=1;let jo;function Nn(o){if((jo==null?void 0:jo.of)===o)return jo.is;let e;try{e=Intl.getCanonicalLocales(o)[0]}catch{}return jo={of:o,is:e},e}function hn(o,e,u){const{origin:f,region:l,pinnedIn:d,skip:g,onStale:v,cacheKey:C=document.documentElement.className,found:T}=u,p=f.left,y=f.top,B=[],N=k=>!l||k.right>l.left&&k.left<l.right&&k.bottom>l.top&&k.top<l.bottom,G=Nn(document.documentElement.lang),te=document.createRange(),he=(k,W,Te=!1,x=getComputedStyle(k),fe)=>{if(g!=null&&g(k))return;const ve=x.display;if(ve==="none"||x.visibility==="hidden")return;const V=W*Number(x.opacity);if(V<.01)return;const pe=Te||k===e?"":x.position;if(pe==="fixed"||pe==="sticky"){B.push({element:k,opacity:W}),T==null||T.pinned.push(k);return}const Ce=()=>{const J=/flex|grid/.test(ve),Q=[];if(x.contentVisibility==="hidden")return;const Qe=k instanceof HTMLDetailsElement&&!k.open?k.querySelector(":scope > summary"):void 0;for(const U of k.childNodes){if(Qe!==void 0&&U!==Qe)continue;if(!(U instanceof Element)){Q.push({node:U,childStyle:null,layer:1,z:0});continue}const $=getComputedStyle(U);let Ie;const je=$.position;if(je!=="fixed"&&je!=="sticky"&&$.display!=="contents"&&(Ie=U.getBoundingClientRect(),Ka(Ie)||!N(Ie)))continue;const[gt,me]=An($,J);Q.push({node:U,childStyle:$,layer:gt,z:me,rect:Ie})}Q.sort((U,$)=>U.layer-$.layer||U.z-$.z);for(const{node:U,childStyle:$,rect:Ie}of Q)$?he(U,V,!1,$,Ie):U.nodeType===Node.TEXT_NODE&&(o.globalAlpha=V,Rn(o,U,x,p,y,G,N,te))};if(ve==="contents"){Ce();return}const Ne=fe??k.getBoundingClientRect();if(Ka(Ne)||!N(Ne))return;if(T){if(Te)T.touched=!0;else if(!T.loose){const J=k.style;T.loose=x.animationName!=="none"||x.backgroundImage!=="none"&&x.backgroundAttachment.includes("fixed")||!!J&&!!(J.transform||J.translate||J.rotate||J.scale)}}const j={x:Ne.left-p,y:Ne.top-y,w:Ne.width,h:Ne.height},F=Ln(x.clipPath,j);F&&(o.save(),o.clip(F));try{const J=Cn(x,j);J?Bn(o,j,J,()=>we(k,x,Ne,j,V,Ce)):we(k,x,Ne,j,V,Ce)}finally{F&&o.restore()}},we=(k,W,Te,x,fe,ve)=>{let V;const pe=()=>V??(V=bn(W,Te.width,Te.height)),Ce=/blur\(([\d.]+)px\)/.exec(W.backdropFilter);Ce&&kn(o,x,pe(),Number(Ce[1])),o.globalAlpha=fe;const Ne=W.backgroundClip!=="text",j=Ne?W.backgroundColor:"";if(Ne&&Vo(j)&&(o.beginPath(),o.roundRect(x.x,x.y,x.w,x.h,pe()),o.fillStyle=j,o.fill()),Ne&&W.backgroundImage!=="none"){const J={...x};l&&(J.x=Math.max(x.x,l.left-p),J.y=Math.max(x.y,l.top-y),J.w=Math.min(x.x+x.w,l.right-p)-J.x,J.h=Math.min(x.y+x.h,l.bottom-y)-J.y);const Q=W.backgroundAttachment.includes("fixed")?{x:-p,y:-y,w:innerWidth,h:innerHeight}:x;o.save(),o.beginPath(),o.roundRect(x.x,x.y,x.w,x.h,pe()),o.clip(),Tn(o,W,Q,J,v),o.restore()}if(W.borderWidth!=="0px"){const J=Fn.map(me=>({width:parseFloat(W[`border${me}Width`])||0,line:W[`border${me}Style`],color:W[`border${me}Color`]})),[Q,Qe,U,$]=J.map(me=>me.width),Ie=J.every(me=>me.width===Q&&me.line===J[0].line&&me.color===J[0].color),je=[[x.x,x.y],[x.x+x.w,x.y],[x.x+x.w,x.y+x.h],[x.x,x.y+x.h]],gt=[[x.x+$,x.y+Q],[x.x+x.w-Qe,x.y+Q],[x.x+x.w-Qe,x.y+x.h-U],[x.x+$,x.y+x.h-U]];J.forEach(({width:me,line:xt,color:s},w)=>{if(!(!(me>0)||xt==="none"||!Vo(s)||Ie&&w>0)){if(o.save(),o.beginPath(),Ie)o.roundRect(x.x+me/2,x.y+me/2,x.w-me,x.h-me,yn(pe(),me/2));else{const[P,z,H,ne]=[je[w],je[(w+1)%4],gt[(w+1)%4],gt[w]];rn(pe())&&(o.roundRect(x.x,x.y,x.w,x.h,pe()),o.clip(),o.beginPath());for(const[K,At]of[ko(P,ne),ko(z,H),ko(H,z),ko(ne,P)])o.lineTo(K,At);o.clip(),o.beginPath();const ie=[(P[0]+ne[0])/2,(P[1]+ne[1])/2],$e=[(z[0]+H[0])/2,(z[1]+H[1])/2];o.moveTo(...ko(ie,$e)),o.lineTo(...ko($e,ie))}o.lineWidth=me,o.strokeStyle=s,o.setLineDash(xt==="dashed"?[4,3]:[]),o.stroke(),o.restore()}})}if(k instanceof SVGSVGElement){En(o,k,W.color,x,v,C);return}if(k instanceof HTMLCanvasElement){k.width&&k.height&&Bo(k)&&o.drawImage(k,x.x,x.y,x.w,x.h);return}if(k instanceof HTMLImageElement){const J=k.currentSrc||k.src;if(!J)return;const Q=k.complete&&k.naturalWidth&&Bo(k,J)?k:ln(J);Ma(Q,v)&&Bo(Q,J)&&Ha(o,Q,Q.naturalWidth,Q.naturalHeight,x,pe(),W);return}if(k instanceof HTMLVideoElement){k.readyState>=2&&k.videoWidth&&Bo(k,k.currentSrc)&&Ha(o,k,k.videoWidth,k.videoHeight,x,pe(),W);return}const F=k!==e&&W.overflow!=="visible"&&k!==document.body&&k!==document.documentElement;F&&(o.save(),o.beginPath(),o.roundRect(x.x,x.y,x.w,x.h,pe()),o.clip()),ve(),F&&o.restore()};he(e,1);for(let k=0;k<B.length;k++){if(d){const W=B[k].element.getBoundingClientRect();if(!(W.right>d.left&&W.left<d.right&&W.bottom>d.top&&W.top<d.bottom))continue}he(B[k].element,B[k].opacity,!0)}o.globalAlpha=1}function _n(o,e,u,f,l){hn(o,e,{...l,origin:u,region:{left:u.left-f,top:u.top-f,right:u.left+u.width+f,bottom:u.top+u.height+f}})}function Bt(o,e,{omega:u,zeta:f},l){const d=o.x-e;if(f>.9995){const C=o.v+u*d,T=Math.exp(-u*l);o.x=e+(d+C*l)*T,o.v=(o.v-u*C*l)*T}else{const C=u*Math.sqrt(1-f*f),T=(o.v+f*u*d)/C,p=Math.exp(-f*u*l),y=Math.cos(C*l),B=Math.sin(C*l),N=(d*y+T*B)*p;o.x=e+N,o.v=p*C*(T*y-d*B)-f*u*N}const g=Math.max(1,Math.abs(e)),v=Math.abs(o.x-e)<5e-4*g&&Math.abs(o.v)<.005*g;return v&&(o.x=e,o.v=0),!v}const Jo={amount:3.55,stack:3,select:.45,selectReach:1.6,selectSpread:1.2,selectLeave:.5,reach:1.65,spread:3,hold:.2,riseSpeed:60,fadeSpeed:5.5,spreadSpeed:5,cover:.9,coverUntil:.1,coverFadeSpeed:10,halo:.35},xe={line:1,band:.7,depth:.58,fall:1,soft:1,gain:1.8,dim:.65,under:.08,underFull:.24,reach:.55,reachMin:24,reachMax:96,near:.25,mid:.35,far:.4,bounce:.6,tint:1,fade:600},wa={...Jo,reach:.7,spread:.7,riseSpeed:24,coverUntil:.5},Pn={hold:.05,riseSpeed:90,fadeSpeed:11,spreadSpeed:10};({...Jo});({...wa});const Ot={strength:.3,strengthDark:.16,press:1,size:.9,sizeMin:36,sizeMax:180,rise:.24,riseBounce:.2,fade:.42},It={press:{omega:16,zeta:.6},hoverX:{omega:17,zeta:.42},hoverY:{omega:12,zeta:.34},dropletOut:{omega:5,zeta:.72},dropletIn:{omega:13,zeta:.7},budBody:{omega:9,zeta:.6},budOut:{omega:10.8,zeta:.75},budIn:{omega:31.46,zeta:1},slide:{omega:14,zeta:.75},drag:{omega:40,zeta:.999}},Ue={smallUntil:72,smallReach:4,smallReachPerPx:.15,reach:3,reachPerPx:.04,reachMax:10,resistance:.55,follow:.18,followPerPx:5e-4,release:.5,releaseBounce:.42,stretch:.5,stretchPerSpeed:7e-5,stretchPerDrift:5e-5,smallStretchMax:.2,stretchMax:.12,driftIn:12,driftOut:10},eo={on:!0,reach:1.2,reachMin:2,reachMax:6,light:.07,lightFade:1};function dn(o){return Math.min(Math.max(eo.reach*o,eo.reachMin),Math.max(eo.reachMin,eo.reachMax))}const Dt={wait:.117,lead:.05,stagger:.02,from:.5,seed:.35,grown:.55,grownStep:.05,overshoot:.06,softness:.26},fa=new WeakSet;let On="default";const Qa=new Set;function In(o){return Qa.add(o),()=>void Qa.delete(o)}const Dn=o=>o??On,zn=`[data-glass-tempo=quick]{--glass-swap-time:.25s;--glass-swap-ease:cubic-bezier(0.23,1,0.32,1);--glass-letter-time:.25s;--glass-letter-ease:cubic-bezier(0.23,1,0.32,1)}
[data-glass-tempo=default]{--glass-swap-time:.38s;--glass-swap-ease:cubic-bezier(.2,.8,.2,1);--glass-letter-time:.4s;--glass-letter-ease:ease-out}`;function Za(o,e,u=.55){return e>0?Math.sign(o)*e*(1-1/(Math.abs(o)*u/e+1)):0}const rt=(o,e,u)=>o+(e-o)*u,q=(o,e=0,u=1)=>Math.max(e,Math.min(u,o)),zt=(o,e,u)=>{const f=q((u-o)/(e-o));return f*f*(3-2*f)},Co=(o,e,u)=>[rt(o[0],e[0],u),rt(o[1],e[1],u),rt(o[2],e[2],u)],Un=o=>`rgb(${Math.round(o[0]*255)} ${Math.round(o[1]*255)} ${Math.round(o[2]*255)})`,$n=o=>!!o&&o!=="transparent"&&!/rgba\(.*,\s*0\)$/.test(o)&&!/\/\s*0\)$/.test(o);function Xn(o){for(let e=o;e;e=e.parentElement){const u=getComputedStyle(e).backgroundColor;if($n(u))return u}return getComputedStyle(document.documentElement).colorScheme.includes("dark")?"black":"white"}const qo=120,en=["uDrops[0]","uDrops[1]","uDrops[2]","uDrops[3]"],Wn=`#version 300 es
in vec2 a;
void main() { gl_Position = vec4(a, 0.0, 1.0); }
`,Gn=`#version 300 es
precision highp float;
uniform sampler2D uWas, uNext;
uniform vec4 uMix;
out vec4 o;
void main() {
  vec2 st = gl_FragCoord.xy / vec2(textureSize(uNext, 0)) + uMix.xy;
  o = mix(textureLod(uWas, st, 0.0), texelFetch(uNext, ivec2(gl_FragCoord.xy), 0), uMix.z);
}
`,Hn=`#version 300 es
precision highp float;
uniform vec2 uSize, uCenter, uHalf, uLightDir;
uniform float uUnit, uDevicePx, uRadius, uBevel, uBodyX, uBand, uFieldRadius;
// The body's four corners, where they differ (GlassLens.corners): top left, top right, bottom
// right, bottom left. uCorners is their radius, uFieldCorners the radius the bend follows at each
// (as uRadius and uFieldRadius, which all four equal on every other glass).
uniform vec4 uCorners, uFieldCorners;
uniform vec3 uDrop;
// More droplets (GlassLens.droplets), four at most: centre, radius, bridge softness.
uniform vec4 uDrops[4];
uniform float uDropCount;
uniform vec4 uBlob;
uniform vec2 uBlobShape, uBlobNeck, uBlobFade;
uniform float uRim, uCaustic, uInner, uTopRefl, uTopBase, uRimWidth, uFresnel;
uniform float uShadow, uShadowSoft, uShadowOffset, uShadowFlush;
uniform float uLightMix, uEdgeClear;
uniform vec3 uSurface, uColor, uBorder;
uniform float uBorderWidth, uBorderAlpha;
// An outline (GlassLens.outline): its colour and opacity, and its width.
uniform vec4 uOutline;
uniform float uOutlineWidth;
uniform sampler2D uBack, uFront;
uniform float uTextured, uRefract, uMag, uDisp, uBlurCenter, uBlurEdge, uBlurShift, uFrost, uFrostBlur, uFrostMix;
uniform float uFrostEdge, uSaturation, uBendCurve, uEdgeBand;
uniform vec2 uRadial;
uniform vec4 uBezel;
uniform float uBezelShine;
uniform vec4 uGlow;
uniform vec2 uGlowHalo;
uniform float uGlowBlob;
uniform vec4 uLight;
uniform vec4 uBlobMat;
uniform vec4 uBlobLine;
uniform vec4 uBlobLook;
// The frost of large glass, worked out beforehand at a fraction of the size (FROST_PASS in the
// engine). uFrostPass.x: 0 = no such picture, the frost is worked out here as ever; 1 = this draw
// is that picture; 2 = this draw reads it. Then how many pixels one of its texels covers each
// way, and 1 / (that x the picture's size), to find a pixel in it.
uniform sampler2D uFrostPic;
uniform vec4 uFrostPass;
// How many halvings smaller the picture of the page was painted (BACK_SKIP in the engine): its
// mip levels are read that many lower.
uniform float uBackSkip;
uniform float uCssPx;
uniform sampler2D uAround;
uniform vec4 uAroundBox;
uniform float uAroundScale, uReach;
uniform vec4 uMirror, uSeen;
uniform vec2 uBounce;
uniform float uFall, uSoft;
uniform vec2 uUnder;
// The glass this one melts into (COHESION), up to four, in this glass's design units. uNear: centre
// (from the lens centre) and half size. uNearShape: corner radius, the radius its bend follows (as
// uFieldRadius), the bridge's softness, bevel. What the two share across the bridge: uNearTint
// (tint colour and how much of it covers clear glass, or the colour of tinted glass), uNearLine
// (rim line colour and opacity), uNearLook (bend, 1 = clear, rim line width, cursor light angle),
// uNearShade (shadow, its softness and offset, its design unit in this glass's), uNearMirror (as
// uMirror.z, uReach and uSoft, and how much it mirrors, × this glass's) and the light of a press,
// uNearGlow and uNearLight (as uGlow and uLight).
// uNearPair: 1 = that glass's canvas lies over this one's; how joined the two are (0 = apart, 1 =
// the bridge between them has some body: the light of a press on either fills both).
uniform float uNearCount;
uniform vec4 uNear[4], uNearShape[4], uNearTint[4], uNearLine[4], uNearLook[4], uNearShade[4], uNearMirror[4], uNearGlow[4], uNearLight[4];
uniform vec2 uNearPair[4];
// How far the light of a press runs into the glass it reaches before it has faded (× its half height).
uniform float uNearFade;
out vec4 outColor;

// design units -> texture uv (textures are uploaded flipped: top row at v = 1)
vec2 toUv(vec2 d) {
  vec2 q = d * uUnit;
  return clamp(vec2(q.x / uSize.x, 1.0 - q.y / uSize.y), vec2(0.0005), vec2(0.9995));
}
vec3 backdrop(vec2 st, float lod) {
  vec4 c = textureLod(uBack, st, max(lod - uBackSkip, 0.0));
  return c.rgb + (1.0 - c.a) * uSurface;
}
// What surrounds the glass (GlassLens.reflection), at a point of the canvas in design units and
// blurred over spread. Where the picture is empty, or there is none, it is the surface colour.
vec3 around(vec2 d, float spread) {
  vec2 st = clamp((d - uAroundBox.xy) / uAroundBox.zw, vec2(0.002), vec2(0.998));
  vec4 c = textureLod(uAround, vec2(st.x, 1.0 - st.y), log2(max(spread * uAroundScale, 1.0)));
  return c.rgb + (1.0 - c.a) * uSurface;
}
// Frosted glass: the backdrop under a gaussian blur of deviation sigma (design units),
// gathered from 32 taps on a golden-angle spiral out to 2.5 deviations. Each tap reads a
// mip about as wide as the gap between taps, so the frost stays smooth while the backdrop moves.
vec3 frosted(vec2 p, float sigma) {
  float lod = max(log2(sigma * 0.8 * uUnit) - 0.5, 0.0);
  vec3 sum = vec3(0.0);
  float total = 0.0;
  for (int i = 0; i < 32; i++) {
    float f = float(i) + 0.5;
    float r = sqrt(f / 32.0) * 2.5 * sigma;
    float a = f * 2.39996323;
    float w = exp(-0.5 * r * r / (sigma * sigma));
    sum += backdrop(toUv(p + r * vec2(cos(a), sin(a))), lod) * w;
    total += w;
  }
  return sum / total;
}
// The sharp bend: the backdrop at p pushed by bend, its colours split slightly.
vec3 bent(vec2 p, vec2 bend, float split, float lod) {
  return vec3(
    backdrop(toUv(p + bend * (1.0 + split)), lod).r,
    backdrop(toUv(p + bend), lod).g,
    backdrop(toUv(p + bend * (1.0 - split)), lod).b);
}
float roundRect(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
// The body: a rounded box with a radius of its own in each corner. (The four distances agree
// where the quadrants meet: away from a corner, a rounded box does not depend on its radius.)
float bodyRect(vec2 p, vec4 r) {
  return roundRect(p, uHalf, p.x < 0.0 ? (p.y < 0.0 ? r.x : r.w) : (p.y < 0.0 ? r.y : r.z));
}
float melt(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (a - b) / k, 0.0, 1.0);
  return mix(a, b, h) - k * h * (1.0 - h);
}
// The glass shape: a pill body, smoothly unioned with a separating droplet.
float bodyShape(vec2 p) {
  float body = bodyRect(p - vec2(uBodyX, 0.0), uCorners);
  if (uDrop.y > 0.0) {
    float d = length(p - vec2(uDrop.x, 0.0)) - uDrop.y;
    float k = max(uDrop.z, 1e-3);
    float h = clamp(0.5 + 0.5 * (d - body) / k, 0.0, 1.0);
    body = mix(d, body, h) - k * h * (1.0 - h);
  }
  // A row of droplets: each melts into the body and the droplets before it, so they leave as a chain.
  for (int i = 0; i < 4; i++) {
    if (float(i) >= uDropCount) break;
    body = melt(length(p - uDrops[i].xy) - uDrops[i].z, body, max(uDrops[i].w, 1e-3));
  }
  return body;
}
// ...and with the optional second box (uBlobShape.y = its bridge softness, 0 = none).
float blobSoft(vec2 p) {
  float k = uBlobShape.y;
  if (uBlobNeck.y > 0.0) {
    float n = (p.x - uBlobNeck.x) / uBlobNeck.y;
    // A peaked falloff: as the softness drops, the bridge thins into a thread before it breaks.
    k *= exp(0.2 - sqrt(n * n + 0.04));
  }
  // On a small body the bridge belongs to the side that faces the second box: towards the far
  // edge the softness fades out (uBlobFade: how much, and how far in), or it raises a ridge there.
  if (uBlobFade.x > 0.0) {
    float back = smoothstep(-uHalf.y, -uHalf.y + 2.0 * uHalf.y * max(uBlobFade.y, 0.01), p.y * sign(uBlob.y));
    k *= mix(1.0, back, uBlobFade.x);
  }
  return max(k, 1e-3);
}
// The glass's own shape: the body, its droplet and its blob.
float selfShape(vec2 p) {
  float s = bodyShape(p);
  if (uBlobShape.y <= 0.0) return s;
  return melt(roundRect(p - uBlob.xy, uBlob.zw, uBlobShape.x), s, blobSoft(p));
}
// A glass this one melts into (COHESION): a rounded box.
float nearBox(int i, vec2 p) {
  return roundRect(p - uNear[i].xy, uNear[i].zw, uNearShape[i].x);
}
// The shape: its own, melted into every glass within reach.
float shape(vec2 p) {
  float s = selfShape(p);
  for (int i = 0; i < 4; i++) {
    if (float(i) >= uNearCount) break;
    s = melt(nearBox(i, p), s, max(uNearShape[i].z, 1e-3));
  }
  return s;
}
// What casts the drop shadow: the body alone once a blob has a glass of its own.
float caster(vec2 p) {
  return uBlobShape.y > 0.0 && uBlobLine.z > 0.5 ? bodyShape(p) : shape(p);
}
// The body with corners at least as round as the bend is deep (see uBand in main).
float field(vec2 p) {
  float f = bodyRect(p - vec2(uBodyX, 0.0), uFieldCorners);
  if (uBlobShape.y > 0.0) f = melt(roundRect(p - uBlob.xy, uBlob.zw, uBlobShape.x), f, blobSoft(p));
  for (int i = 0; i < 4; i++) {
    if (float(i) >= uNearCount) break;
    f = melt(roundRect(p - uNear[i].xy, uNear[i].zw, uNearShape[i].y), f, max(uNearShape[i].z, 1e-3));
  }
  return f;
}
// The reference darkens linear colour; on sRGB values the same factor is k^(1/2.2).
float dim(float k) { return pow(clamp(k, 0.0, 1.0), 1.0 / 2.2); }
vec3 dim(vec3 k) { return pow(clamp(k, 0.0, 1.0), vec3(1.0 / 2.2)); }
float height(vec2 p, float bevel) {
  float t = pow(clamp(-shape(p) / bevel, 0.0, 1.0), 1.0 / 1.4);
  return sqrt(1.0 - (1.0 - t) * (1.0 - t));
}
// Radial bend (the SVG card's): towards the centre, strongest at the rim, fading over the
// half size. uRadial is the full bend per axis (design units); uEdgeBand / 0.35 = bendDepth.
float radialRatio(float d) {
  return clamp(1.0 - abs(d) / (min(uHalf.x, uHalf.y) * uEdgeBand / 0.35), 0.0, 1.0);
}
// d = shape(q): the caller has it already.
vec2 radialBend(vec2 q, float d) {
  vec2 c = q - vec2(uBodyX, 0.0);
  float k = pow(radialRatio(d), uBendCurve) * smoothstep(1.5 * uCssPx, -0.5 * uCssPx, d);
  return -c / max(length(c), 1e-4) * k * uRadial;
}
// Frost after the bend: every tap is bent on its own, and taps outside the glass are left
// out (the SVG filter saw nothing beyond the card), so the rim keeps its colour.
vec3 frostedRadial(vec2 q, float dq, float sigma) {
  float lod = max(log2(sigma * 0.8 * uUnit) - 0.5, 0.0);
  vec3 sum = vec3(0.0);
  float total = 0.0;
  for (int i = 0; i < 32; i++) {
    float f = float(i) + 0.5;
    float r = sqrt(f / 32.0) * 2.5 * sigma;
    float a = f * 2.39996323;
    vec2 t = q + r * vec2(cos(a), sin(a));
    // One shape per tap: it masks the tap and bends it.
    float dt = shape(t);
    float w = exp(-0.5 * r * r / (sigma * sigma)) * step(dt, 0.0);
    sum += backdrop(toUv(uCenter + t + radialBend(t, dt)), lod) * w;
    total += w;
  }
  return total > 1e-4 ? sum / total : backdrop(toUv(uCenter + q + radialBend(q, dq)), lod);
}
// How much of the frost this deep in the glass is read from the picture (0 = worked out here).
// Within four of the picture's texels of the rim it is worked out in full: it changes too fast
// there for a smaller picture. The picture fades in over the inner half of that band.
float frostDeep(float d) {
  if (uFrostPass.x < 1.5) return 0.0;
  float band = 4.0 * uFrostPass.y * uDevicePx;
  return 1.0 - smoothstep(-band, -0.5 * band, d);
}
vec3 frostPicture() {
  return texture(uFrostPic, gl_FragCoord.xy * uFrostPass.zw).rgb;
}

void main() {
  // The frost's own pass draws one texel for every uFrostPass.y pixels each way, and a little
  // past the rim, so that a pixel on the rim finds its neighbours in the picture.
  bool pre = uFrostPass.x > 0.5 && uFrostPass.x < 1.5;
  vec2 fc = pre ? gl_FragCoord.xy * uFrostPass.y : gl_FragCoord.xy;
  float frostReach = pre ? 1.0 + 2.0 * uFrostPass.y * uDevicePx : 1.0;
  vec2 px = vec2(fc.x, uSize.y - fc.y);
  vec2 local = px / uUnit - uCenter;
  float dist = shape(local);

  // Melted into other glass (COHESION), both canvases draw one body: each its own side of the line
  // where the two glasses are as near (side: how much nearer the nearest neighbour is here). What
  // the look depends on is shared across the bridge: a neighbour takes r / (1 + Σ r) of it, none
  // deep in this glass, half on that line, all of it deep in its own glass. Both canvases work out
  // the same values on the line, so it does not show. Without neighbours, each is this glass's own.
  float side = -1.0;
  float share = 1.0;
  float mine = dist;
  float nearTotal = 1.0;
  float nearT[4] = float[4](0.0, 0.0, 0.0, 0.0);
  float nearD[4] = float[4](0.0, 0.0, 0.0, 0.0);
  float scale = 1.0;
  float bevel = uBevel;
  float refract = uRefract;
  float blurShift = uBlurShift;
  float shadowAmount = uShadow;
  float shadowSoft = uShadowSoft;
  float shadowOffset = uShadowOffset;
  float ny = local.y / uHalf.y;
  float nx = (local.x - uBodyX) / uHalf.x;
  float ly = local.y;
  vec2 lightDir = uLightDir;
  vec3 lineColor = uBorder;
  float lineAlpha = step(1e-4, uBorderWidth) * uBorderAlpha;
  float lineWidth = uBorderWidth;
  vec3 mirrorShape = vec3(uMirror.z, uReach, uSoft);
  float glowNear = 0.0;
  float lightNear = 0.0;
  float ownLight = 1.0;
  if (uNearCount > 0.0) {
    mine = selfShape(local);
    float nearest = 1e9;
    float sumScale = 1.0;
    float sumBevel = uBevel;
    float sumRefract = uRefract;
    vec3 sumShadow = vec3(uShadow, uShadowSoft, uShadowOffset);
    vec3 sumPlace = vec3(ny, nx, ly);
    vec2 sumDir = uLightDir;
    vec3 sumLine = uBorder * lineAlpha;
    float sumAlpha = lineAlpha;
    float sumWidth = uBorderWidth * lineAlpha;
    vec3 sumMirror = mirrorShape;
    float apartAll = 0.0;
    float glowJoined = 0.0;
    float lightJoined = 0.0;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      float d = nearBox(i, local);
      nearD[i] = d;
      nearest = min(nearest, d);
      // How far this point has gone over to the neighbour: 0 to 1 across the bridge's softness.
      float t = clamp(0.5 + (mine - d) / max(uNearShape[i].z, 1e-3), 0.0, 1.0);
      nearT[i] = t;
      float r = t / max(1.0 - t, 1e-4);
      nearTotal += r;
      vec4 n = uNear[i];
      sumScale += r * uNearShade[i].w;
      sumBevel += r * uNearShape[i].w;
      sumRefract += r * uNearLook[i].x;
      sumShadow += r * uNearShade[i].xyz;
      sumPlace += r * vec3((local.y - n.y) / n.w, (local.x - n.x) / n.z, local.y - n.y);
      sumDir += r * vec2(cos(uNearLook[i].w), sin(uNearLook[i].w));
      float a = uNearLine[i].w;
      sumLine += r * a * uNearLine[i].rgb;
      sumAlpha += r * a;
      sumWidth += r * a * uNearLook[i].z;
      sumMirror += r * uNearMirror[i].xyz;
      // The light of a press on either glass: shared like the rest while they are apart, and all of
      // it everywhere once they are joined, so it runs on through the whole body.
      // ...fading as it goes deeper into this glass from the line between them, as a reflection would.
      float join = uNearPair[i].y * exp(-max(d - mine, 0.0) / max(uHalf.y * uNearFade, 0.5));
      float apart = r * (1.0 - join);
      apartAll += apart;
      vec2 gd = (local - uNearGlow[i].xy) / max(uNearGlow[i].z, 1.0);
      float glow = uNearGlow[i].w * exp(-dot(gd, gd));
      float light = uNearLight[i].w * max(1.0 - length(local - uNearLight[i].xy) / max(uNearLight[i].z, 1e-3), 0.0);
      glowNear += apart * glow;
      lightNear += apart * light;
      glowJoined += join * glow;
      lightJoined += join * light;
    }
    side = mine - nearest;
    share = clamp(0.5 - side / (4.0 * uDevicePx), 0.0, 1.0);
    // Lengths built into the look (in design units) follow the shared design unit.
    scale = sumScale / nearTotal;
    bevel = sumBevel / nearTotal;
    refract = sumRefract / nearTotal;
    blurShift = uBlurShift + log2(max(scale, 1e-3));
    shadowAmount = sumShadow.x / nearTotal;
    shadowSoft = sumShadow.y / nearTotal;
    shadowOffset = sumShadow.z / nearTotal;
    ny = sumPlace.x / nearTotal;
    nx = sumPlace.y / nearTotal;
    ly = sumPlace.z / nearTotal;
    if (dot(sumDir, sumDir) > 1e-6) lightDir = normalize(sumDir);
    lineAlpha = sumAlpha / nearTotal;
    if (sumAlpha > 1e-4) {
      lineColor = sumLine / sumAlpha;
      lineWidth = sumWidth / sumAlpha;
    }
    mirrorShape = sumMirror / nearTotal;
    glowNear = glowNear / nearTotal + glowJoined;
    lightNear = lightNear / nearTotal + lightJoined;
    ownLight = 1.0 - apartAll / nearTotal;
  }

  // Drop shadow: tight + ambient, kept near the glass, faded before the canvas edge.
  float vFade = smoothstep(-0.1, 0.9, ny) * 0.92 + 0.08;
  // (uShadowFlush: the shadow is whole from the edge on, with no lighter band between it and the glass.)
  float outside = mix(smoothstep(-4.0 * scale, 14.0 * scale, dist), 1.0, uShadowFlush);
  float near = 1.0 - smoothstep(-6.0 * scale, shadowSoft, caster(local - vec2(0.0, shadowOffset)));
  float far = 1.0 - smoothstep(-10.0 * scale, shadowSoft * 1.5, caster(local - vec2(0.0, shadowOffset * 1.6)));
  float border = min(min(px.x, px.y), min(uSize.x - px.x, uSize.y - px.y));
  float sh = clamp((near + far) * shadowAmount * vFade * outside, 0.0, 0.85) * smoothstep(0.0, 14.0, border);
  // One glass over the other, the upper one's shadow falls across the line between the two, onto
  // the lower one's side, and the shared place (ny) there says "above my middle: no shadow": the
  // shadow would stop at the line. So stacked glasses each cast their own shadow whole, on both
  // sides of the line, as two that have not melted do (see share below). stacked: 0 for glasses
  // side by side, where nothing of this is done, to 1 for one right over the other.
  float stacked = 0.0;
  if (uNearCount > 0.0) {
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      vec4 n = uNear[i];
      float gapX = abs(n.x - uBodyX) - uHalf.x - n.z;
      float gapY = abs(n.y) - uHalf.y - n.w;
      stacked = max(stacked, smoothstep(0.0, 1.0, (gapY - gapX) / max(min(uHalf.y, n.w), 1e-3)));
    }
    if (stacked > 0.0) {
      bool alone = uBlobShape.y > 0.0 && uBlobLine.z > 0.5;
      vec2 nearAt = local - vec2(0.0, uShadowOffset);
      vec2 farAt = local - vec2(0.0, uShadowOffset * 1.6);
      float ownNear = 1.0 - smoothstep(-6.0, uShadowSoft, alone ? bodyShape(nearAt) : selfShape(nearAt));
      float ownFar = 1.0 - smoothstep(-10.0, uShadowSoft * 1.5, alone ? bodyShape(farAt) : selfShape(farAt));
      float ownFade = smoothstep(-0.1, 0.9, local.y / uHalf.y) * 0.92 + 0.08;
      float ownOutside = mix(smoothstep(-4.0, 14.0, mine), 1.0, uShadowFlush);
      float own = clamp((ownNear + ownFar) * uShadow * ownFade * ownOutside, 0.0, 0.85) * smoothstep(0.0, 14.0, border);
      sh = mix(sh, own, stacked);
    }
  }
  vec4 outsideCol = vec4(0.0, 0.0, 0.0, 1.0 - dim(1.0 - sh));

  // Glow (see below): its strength here. It stays inside the glass unless a halo is asked for
  // (uGlowHalo: 1 = around the body, 2 = around the blob; and how much).
  float glowAt = 0.0;
  if (uGlow.w > 0.0) {
    vec2 gd = (local - uGlow.xy) / max(uGlow.z, 1.0);
    glowAt = uGlow.w * exp(-dot(gd, gd));
    if (uGlowHalo.x > 0.5) {
      // Past that edge it brightens the page the same way: the page's own colour at its
      // brightest, laid over just thick enough to lift the surface colour to L^(1 / (1 + halo)).
      float edgeDist = uGlowHalo.x > 1.5 ? roundRect(local - uBlob.xy, uBlob.zw, uBlobShape.x) : bodyRect(local - vec2(uBodyX, 0.0), uCorners);
      float halo = glowAt * uGlowHalo.y * exp(-max(edgeDist, 0.0) / 28.0) * smoothstep(0.0, 14.0, border);
      float pageL = max(dot(uSurface, vec3(0.2126, 0.7152, 0.0722)), 1e-4);
      float pageMax = max(max(uSurface.r, uSurface.g), uSurface.b);
      float cover = clamp((pow(pageL, 1.0 / (1.0 + halo)) / pageL - 1.0) * pageMax / max(1.0 - pageMax, 1e-3), 0.0, 1.0);
      outsideCol = vec4(uSurface / max(pageMax, 1e-3) * cover, cover + outsideCol.a * (1.0 - cover));
    }
  }

  // Outside the glass the shadow (and the halo) is the whole pixel: about half of every canvas
  // stops here, before the bevel, the bend and the light are worked out.
  float aa = max(fwidth(dist), 1e-4);
  float mask = 1.0 - smoothstep(-aa, aa, dist);
  // Past the line, the neighbour's own canvas draws the body: here only this glass's share of the
  // shadow the two cast together. Along the line the two canvases cross-fade over a few px: the
  // one beneath draws its glass a little past the line, and the one above fades in over it, so
  // what little the two pictures differ by (each blurs its own picture of the page) does not show
  // as a line. cover: how much of the glass this canvas draws here.
  float cover = 1.0;
  if (uNearCount > 0.0) {
    // (Stacked, each casts its own shadow on both sides: see stacked above.)
    outsideCol *= stacked > 0.0 ? mix(share, 1.0, stacked) : share;
    float fade = 4.0 * uCssPx;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      float s = mine - nearD[i];
      if (uNearPair[i].x > 0.5) cover *= step(s, fade + 2.0 * uDevicePx);
      else cover *= smoothstep(fade, -fade, s);
    }
    if (cover <= 0.0 && !pre) {
      outColor = outsideCol * (1.0 - mask);
      return;
    }
  }
  if (mask <= 0.0 && !pre) {
    outColor = outsideCol;
    return;
  }

  // The lighting belongs to the body. A melted blob takes none of it (no reflection, inner
  // shading, rim light or caustic): its face stays flat, and the light fades out where it begins.
  float lit = 1.0;
  if (uBlobShape.y > 0.0) lit = 1.0 - smoothstep(-2.0, 8.0, bodyRect(local - vec2(uBodyX, 0.0), uCorners));
  // A blob with a glass of its own: its tint, frost and bend take over where the light leaves.
  float own = (1.0 - lit) * uBlobLine.z;
  float frostCover = mix(uFrost, uBlobMat.x, own);
  float frostBlur = mix(uFrostBlur, uBlobMat.y, own);
  float bendCurve = mix(uBendCurve, uBlobMat.z, own);
  float edgeBand = mix(uEdgeBand, uBlobMat.w, own);

  // Surface normal from the bevel height field.
  float e = 1.25 * scale;
  float h = height(local, bevel);
  vec2 grad = vec2(height(local + vec2(e, 0.0), bevel) - h, height(local + vec2(0.0, e), bevel) - h) / e;
  vec3 normal = normalize(vec3(-grad * 42.0 * scale, 1.0));
  float depth = clamp(1.0 - h, 0.0, 1.0);
  float edge = 1.0 - smoothstep(0.0, bevel * edgeBand, -dist);
  vec2 dir = normalize(vec2(shape(local + vec2(e, 0.0)) - dist, shape(local + vec2(0.0, e)) - dist) + 1e-6);

  vec3 glass;
  if (uTextured > 0.5 && uBezel.x > 0.0) {
    // Bezel bend (Glisse's optics, MIT). uBezel: the bevel's width, the pull at the very edge
    // (design units), the zoom, and how far apart the colours are read along the pull.
    // The way in from the rim turns smoothly round each corner: that of a shape whose corners
    // are at least as round as the bevel is wide (the field; see uFieldRadius).
    float fd = field(local);
    vec2 way = normalize(vec2(field(local + vec2(e, 0.0)) - fd, field(local + vec2(0.0, e)) - fd) + 1e-6);
    float x = clamp(-dist / uBezel.x, 0.0, 1.0);
    float pull = uBezel.y * (1.0 - sqrt((2.0 - x) * x));
    vec2 middle = uCenter + vec2(uBodyX, 0.0);
    vec2 base = middle + (local - vec2(uBodyX, 0.0)) / uBezel.z - way * pull;
    vec2 spread = way * pull * uBezel.w;
    // (Read apart by under a fifth of a device px, the colours are one reading.)
    bool split = dot(spread, spread) * uUnit * uUnit >= 0.04;
    if (frostBlur > 0.0 && dist < frostReach) {
      // Frosted: each colour gathers its own patch, where the weight of its readings lies.
      // (Deep in large glass it is read from the frost's own picture, as on every other bend.)
      float deep = frostDeep(dist);
      vec3 frost = deep > 0.0 ? frostPicture() : vec3(0.0);
      if (deep < 1.0) {
        vec3 here = split
          ? vec3(frosted(base + spread * 0.7778, frostBlur).r, frosted(base, frostBlur).g, frosted(base - spread * 0.7778, frostBlur).b)
          : frosted(base, frostBlur);
        frost = mix(here, frost, deep);
      }
      if (pre) {
        outColor = vec4(frost, 1.0);
        return;
      }
      glass = frost;
    } else if (split) {
      // Seven readings along the bend: red weighted to the far end, blue to the near, green
      // between, each as soft as the readings are apart, so the colours run into each other.
      float wide = max(log2(max(length(spread) * uUnit / 3.0, 1.0)), 0.0);
      vec3 a = backdrop(toUv(base + spread), wide);
      vec3 b = backdrop(toUv(base + spread * 0.6667), wide);
      vec3 c = backdrop(toUv(base + spread * 0.3333), wide);
      vec3 d = backdrop(toUv(base), wide);
      vec3 f = backdrop(toUv(base - spread * 0.3333), wide);
      vec3 g = backdrop(toUv(base - spread * 0.6667), wide);
      vec3 k = backdrop(toUv(base - spread), wide);
      glass = vec3(
        (a.r + b.r * 0.6667 + c.r * 0.3333) * 0.5,
        (b.g * 0.3333 + c.g * 0.6667 + d.g + f.g * 0.6667 + g.g * 0.3333) / 3.0,
        (f.b * 0.3333 + g.b * 0.6667 + k.b) * 0.5);
    } else {
      glass = backdrop(toUv(base), 0.0);
    }
    if (uSaturation != 1.0) glass = max(mix(vec3(dot(glass, vec3(0.2126, 0.7152, 0.0722))), glass, uSaturation), 0.0);
  } else if (uTextured > 0.5 && (uRadial.x > 0.0 || uRadial.y > 0.0)) {
    // Radial bend, then frost: the old SVG card's rim.
    float ratio = radialRatio(dist);
    float sharpLod = max(uBlurShift, 0.0);
    if (uFrostBlur > 0.0 && dist < frostReach) {
      float deep = frostDeep(dist);
      vec3 frost = deep > 0.0 ? frostPicture() : vec3(0.0);
      if (deep < 1.0) frost = mix(frostedRadial(local, dist, uFrostBlur * mix(1.0, uFrostEdge, pow(ratio, 1.3))), frost, deep);
      if (pre) {
        outColor = vec4(frost, 1.0);
        return;
      }
      glass = uFrostMix < 1.0 ? mix(bent(uCenter + local, radialBend(local, dist), uDisp * 0.35, sharpLod), frost, uFrostMix) : frost;
    } else {
      glass = bent(uCenter + local, radialBend(local, dist), uDisp * 0.35, sharpLod);
    }
    if (uSaturation != 1.0) glass = max(mix(vec3(dot(glass, vec3(0.2126, 0.7152, 0.0722))), glass, uSaturation), 0.0);
  } else if (uTextured > 0.5) {
    // Refraction: magnify the middle, bend inwards at the rim, split colours slightly.
    // A lens with square corners (uBand > 0) bends deeper than its corner radius. The
    // bend then follows a shape whose corners are at least that round: on the real
    // shape its direction would break along the diagonals. Mask and light keep the real shape.
    float bendEdge = edge;
    vec2 bendDir = dir;
    if (uBand > 0.0) {
      float fd = field(local);
      bendDir = normalize(vec2(field(local + vec2(e, 0.0)) - fd, field(local + vec2(0.0, e)) - fd) + 1e-6);
      bendEdge = 1.0 - smoothstep(0.0, uBand, -fd);
    }
    vec2 magnified = local / (uMag * h + 1.0);
    vec2 bend = -bendDir * refract * pow(bendEdge, bendCurve);
    float split = uDisp * 0.35 * (1.0 - own);
    float lod = max(mix(uBlurCenter, uBlurEdge, pow(bendEdge, 1.3)) + blurShift, 0.0);
    vec2 at = uCenter + magnified;
    if (frostBlur > 0.0 && dist < frostReach) {
      // Frosted (inside the glass only: outside, nothing of it shows). The frost hides the
      // colour split, so one bent point is enough; uFrostMix lets the sharp bend show through.
      float deep = frostDeep(dist);
      vec3 frost = deep > 0.0 ? frostPicture() : vec3(0.0);
      if (deep < 1.0) frost = mix(frosted(at + bend, frostBlur * mix(1.0, uFrostEdge, pow(bendEdge, 1.3))), frost, deep);
      if (pre) {
        outColor = vec4(frost, 1.0);
        return;
      }
      glass = uFrostMix < 1.0 ? mix(bent(at, bend, split, lod), frost, uFrostMix) : frost;
    } else {
      glass = bent(at, bend, split, lod);
    }
    // Vibrancy: what shows through, more (or less) saturated; a blob's own glass has its own.
    float vivid = mix(uSaturation, uBlobLook.w, own);
    if (vivid != 1.0) glass = max(mix(vec3(dot(glass, vec3(0.2126, 0.7152, 0.0722))), glass, vivid), 0.0);
  } else {
    // Tinted glass: its own colour in the middle, thinning towards the rim.
    glass = mix(uSurface, uColor, 1.0 - edge * uEdgeClear);
  }

  // (The frost's own pass ends here: where there is no frost, its picture is empty.)
  if (pre) {
    outColor = vec4(0.0);
    return;
  }

  // Top reflection.
  float top = ((1.0 - smoothstep(-0.05, 0.75, ny)) * (1.0 - nx * 0.12) * uTopRefl * 0.6 + uTopBase) * lit;
  vec3 topDim = dim(1.0 - vec3(1.0, 1.0, 0.72) * top);
  glass *= topDim;
  vec3 seenThrough = glass;

  // Frosted resting state: a still lens is the flat highlight colour.
  glass = mix(glass, mix(uColor, uBlobLook.rgb, own), frostCover * step(0.5, uTextured));
  // Melted into a neighbour (COHESION), the glass turns into that one's tint or colour across the
  // bridge. Clear glass beside tinted turns all the way by the line, for the tinted side cannot
  // draw what lies behind: that one keeps its own look, and the clear side meets it there.
  float mirrorShare = 1.0;
  if (uNearCount > 0.0) {
    vec3 sumLook = glass;
    float sumW = 1.0;
    float sumMirrors = 1.0;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      bool clearNear = uNearLook[i].y > 0.5;
      float t = clearNear == (uTextured > 0.5) ? nearT[i] : (clearNear ? 0.0 : min(1.0, 2.0 * nearT[i]));
      float w = t / max(1.0 - t, 1e-4);
      vec3 look = clearNear ? mix(seenThrough, uNearTint[i].rgb, uNearTint[i].a) : mix(uSurface, uNearTint[i].rgb, 1.0 - edge * uEdgeClear) * topDim;
      sumLook += w * look;
      sumW += w;
      sumMirrors += w * uNearMirror[i].w;
    }
    glass = sumLook / sumW;
    // What it mirrors is shared the same way: towards tinted glass, which mirrors nothing, it fades
    // out. Each canvas mirrors its own picture of the surroundings, so the mirror fades out across
    // the bridge too, to nothing on the line: the middle of one body mirrors nothing anyway.
    mirrorShare = sumMirrors / sumW;
    for (int i = 0; i < 4; i++) {
      if (float(i) >= uNearCount) break;
      mirrorShare *= 1.0 - 4.0 * nearT[i] * (1.0 - nearT[i]);
    }
  }

  // Inner shading: just inside the rim, a wide band on the left, a deep ring.
  float up = clamp(-dir.y, 0.0, 1.0);
  float right = clamp(dir.x, 0.0, 1.0);
  float left = clamp(-dir.x, 0.0, 1.0);
  float down = clamp(dir.y, 0.0, 1.0);
  float inner = uInner * lit;
  float innerBand = smoothstep(bevel * -0.19, bevel * -0.024, dist);
  glass *= dim(1.0 - innerBand * (up + left * 0.6 + right * 0.3 + down * 0.15) * inner * 2.2);
  float deepBand = smoothstep(bevel * -0.73, bevel * -0.13, dist);
  glass *= dim(1.0 - deepBand * left * inner * 2.0);
  float hx = (dist + bevel * 0.45) / (bevel * 0.26);
  float ring = exp(-hx * hx);
  glass *= dim(1.0 - ring * (right * 0.9 + up * 0.5 + left * 0.4 + down * 0.3) * inner * 1.5);

  // Rim light + fresnel; leans a little towards the cursor when there is one.
  float fresnel = pow(clamp(1.0 - normal.z, 0.0, 1.0), 6.0);
  float rimW = max(uDevicePx * 1.1, scale) * uRimWidth;
  float rimLine = 1.0 - smoothstep(0.0, rimW * 1.6, abs(dist + rimW * 1.8));
  float fall = exp(-(ly / (30.0 * scale)) * (ly / (30.0 * scale)));
  float studio = right * right * fall * 0.9 + down * down * 0.2 + left * left * 0.55;
  float lightCos = dot(dir, lightDir);
  float facing = clamp(lightCos, 0.0, 1.0);
  float away = clamp(-lightCos, 0.0, 1.0);
  float aimed = facing * facing * 0.9 + away * away * 0.55;
  float lean = uLightMix * 0.4;
  float rimDir = mix(studio, aimed, lean);
  float front = mix(right, facing, lean);
  float back = mix(left, away, lean);
  // What this point of the glass mirrors. The bevel is a curved mirror: its very edge looks far
  // out, the way the rim faces there, and the look shortens with depth, down to nothing at the
  // band's inner end (uMirror.z). So a neighbour's picture is squeezed into the rim, deepest
  // where it is nearest and thinner as the rim turns away from it: a crescent on a round glass,
  // on a pill a band that tapers round the ends. Each point gathers a soft patch of the
  // surroundings (uSoft wide) at three places along its look, so the picture has no hard edge.
  // What the glass lies on is gathered the same way on the rim's inner side, as far in as the
  // look goes out (no further than the glass's shorter half): the mirror shows what differs from
  // that, so a picture the glass lies on is not taken for a neighbour. It counts once it differs
  // from the page's surface by more than a neighbour's colour can reach in through those soft
  // patches (uUnder: from where, and where in full): on a plain page it is the surface itself.
  float into = clamp(-dist / mirrorShape.x, 0.0, 1.0);
  float look = mirrorShape.y * (1.0 - into);
  vec2 rimAt = uCenter + local - dir * dist;
  vec2 across = vec2(-dir.y, dir.x) * mirrorShape.z * 0.7;
  bool mirrors = uMirror.x + uMirror.y > 0.0 && into < 1.0;
  float inside = min(uHalf.x, uHalf.y);
  vec3 seen = vec3(0.0);
  vec3 under = mirrors ? vec3(0.0) : uSurface;
  for (int i = 0; i < 3; i++) {
    float ahead = look * (0.4 + 0.3 * float(i));
    vec2 at = rimAt + dir * ahead;
    seen += (around(at, mirrorShape.z) * 0.4 + around(at + across, mirrorShape.z) * 0.3 + around(at - across, mirrorShape.z) * 0.3) * uSeen[i];
    if (mirrors) {
      vec2 below = rimAt - dir * min(ahead, inside);
      under += (around(below, mirrorShape.z) * 0.4 + around(below + across, mirrorShape.z) * 0.3 + around(below - across, mirrorShape.z) * 0.3) * uSeen[i];
    }
  }
  vec3 lies = abs(under - uSurface);
  under = mix(uSurface, under, smoothstep(uUnder.x, uUnder.y, max(max(lies.r, lies.g), lies.b)));
  // The light is white where it lands; the far side and the bottom are lit by what bounces back
  // from the surroundings, and take their colour (white from anything dark or grey).
  float seenMax = max(max(seen.r, seen.g), seen.b);
  vec3 bounce = mix(vec3(1.0), seen / max(seenMax, 1e-3), smoothstep(0.08, 0.5, seenMax) * uBounce.y);
  vec3 rimCol = mix(vec3(1.0), bounce, down * 0.6);
  rimCol = mix(rimCol, bounce * uBounce.x, back * 0.85);
  glass += rimCol * (rimLine * rimDir * uRim + fresnel * front * uFresnel * step(0.001, uRim)) * lit;

  // Reflection: the rim mirrors what differs from what the glass lies on (the page's surface, or
  // the picture under it). A neighbour of another colour shows on the rim that faces it; a darker
  // one dims it a little. What lies under the glass itself shows through it and is mirrored
  // nowhere: the tint covers the glass to its edge.
  // (uMirror: on the line, in the band inside it, that band's depth, the dimming. uSeen.w: the gain.)
  // much: how far what is seen differs from what is under; hue: that difference at full strength.
  vec3 differs = (seen - under) * uSeen.w;
  float much = max(max(abs(differs.r), abs(differs.g)), abs(differs.b));
  vec3 hue = differs / max(much, 1e-4);
  much = min(much, 1.0);
  // On the rim it is the rim light's own line, no thicker; the band begins inside that line.
  float band = pow(1.0 - into, uFall) * uMirror.y * smoothstep(0.0, rimW * 1.8, -dist);
  float mirror = min(lit * max(rimLine * uMirror.x, band), 1.0) * much * mirrorShare;
  // What it lacks of the colour under the glass is taken out of the glass; then the glass is
  // lifted towards the neighbour's colour: dark glass mirrors it on any page.
  glass *= 1.0 - max(-hue, 0.0) * mirror * uMirror.w;
  glass += max(clamp(under + hue, 0.0, 1.0) - glass, 0.0) * mirror;

  // Glow: light let in at one point, fading smoothly with distance. It brightens whatever glass
  // is near, evenly from the middle to the rim, a melted blob included (the halo is above),
  // unless the light is kept to the body (uGlowBlob: how much of it the blob takes).
  // Melted, the light of a press on a neighbour runs on into this side of the bridge.
  float glassL = max(dot(glass, vec3(0.2126, 0.7152, 0.0722)), 1e-4);
  float glowHere = glowAt * mix(uGlowBlob, 1.0, lit);
  if (uNearCount > 0.0) glowHere = glowHere * ownLight + glowNear;
  glass *= pow(glassL, 1.0 / (1.0 + glowHere)) / glassL;

  // Pointer light (LIGHT): white laid over the glass, strongest where the press landed and falling
  // off evenly to nothing at its radius. (uLight: its centre, its radius, how white.)
  float white = uLight.w > 0.0 ? uLight.w * max(1.0 - length(local - uLight.xy) / max(uLight.z, 1e-3), 0.0) : 0.0;
  if (uNearCount > 0.0) white = white * ownLight + lightNear;
  if (white > 0.0) glass = mix(glass, vec3(1.0), min(white, 1.0));

  // Caustic: warm light gathering inside the bottom edge.
  glass += vec3(1.0, 0.92, 0.86) * smoothstep(0.72, 0.98, depth) * down * uCaustic * lit;

  // Bordered body (outline buttons): a flat line just inside the edge.
  glass = mix(glass, lineColor, smoothstep(-lineWidth - aa, -lineWidth + aa, dist) * lineAlpha);
  // An outline on the very edge, over that line: what is left of the line shows just inside it.
  if (uOutlineWidth > 0.0) glass = mix(glass, uOutline.rgb, smoothstep(-uOutlineWidth - aa, -uOutlineWidth + aa, dist) * uOutline.a);
  // The light on a bezel's rim (Glisse's, as iOS draws it): a line brightest at the very edge
  // and gone 1.22px in, slightly bowed. A light from the upper left lights the left side and the
  // top, its echo the right side and the bottom; it fades out over the corners between and is a
  // little wider on the two it faces.
  if (uBezelShine > 0.0) {
    float toLight = abs(dir.x + dir.y);
    float along = max(-dist, 0.0) / (1.22 * uCssPx * sqrt(max(1.0, toLight)));
    if (along < 1.0) glass = mix(glass, vec3(1.0), uBezelShine * pow(min(1.0, toLight), 1.5) * (1.0 - pow(along, 1.5)));
  }
  // ...and the line of a blob with its own glass, in its own shade.
  glass = mix(glass, vec3(uBlobLine.w), smoothstep(-uBlobLine.x - aa, -uBlobLine.x + aa, dist) * uBlobLine.y * own);
  vec4 col = mix(outsideCol, vec4(clamp(glass, 0.0, 1.0), 1.0), mask * cover);
  // Front layer (selected labels) sits on the frosted pill and fades as the lens clears.
  vec4 fg = texture(uFront, gl_FragCoord.xy / uSize) * mask * cover * uFrost * step(0.5, uTextured);
  outColor = fg + col * (1.0 - fg.a);
}
`;function jn(){const o=document.createElement("canvas"),e=o.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1});if(!e)return null;const u=(t,a)=>{const i=e.createShader(t);return i?(e.shaderSource(i,a),e.compileShader(i),i):null},f=u(e.VERTEX_SHADER,Wn),l=u(e.FRAGMENT_SHADER,Hn),d=e.createProgram();if(!f||!l||!d)return null;if(e.attachShader(d,f),e.attachShader(d,l),e.linkProgram(d),!e.getProgramParameter(d,e.LINK_STATUS)){for(const t of[f,l])e.getShaderParameter(t,e.COMPILE_STATUS)||console.warn("[liquid-glass] shader failed to compile",e.getShaderInfoLog(t));return null}e.useProgram(d),e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW);const g=e.getAttribLocation(d,"a");e.enableVertexAttribArray(g),e.vertexAttribPointer(g,2,e.FLOAT,!1,0,0);const v=()=>{const t=document.createElement("canvas");return{canvas:t,ctx:t.getContext("2d")}},C=t=>{e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,t?e.LINEAR_MIPMAP_LINEAR:e.LINEAR)},T=t=>{const a=e.createTexture();return e.bindTexture(e.TEXTURE_2D,a),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,new Uint8Array(4)),C(t),t&&e.generateMipmap(e.TEXTURE_2D),a},p=v(),y=(t,a,i,c)=>t.tex&&t.w===a&&t.h===i?(e.bindTexture(e.TEXTURE_2D,t.tex),!1):(t.tex&&e.deleteTexture(t.tex),t.tex=e.createTexture(),e.bindTexture(e.TEXTURE_2D,t.tex),C(c),e.texStorage2D(e.TEXTURE_2D,c?Math.floor(Math.log2(Math.max(a,i)))+1:1,e.RGBA8,a,i),t.w=a,t.h=i,!0),B=(t,a,i,c)=>{const r=a.width,h=a.height;if(y(t,r,h,i)&&(c=null),c&&p.ctx){const n=Math.min(r,Math.max(p.canvas.width,c.w)),E=Math.min(h,Math.max(p.canvas.height,c.h));(p.canvas.width!==n||p.canvas.height!==E)&&(p.canvas.width=n,p.canvas.height=E),c={x:Math.min(c.x,r-n),y:Math.min(c.y,h-E),w:n,h:E};const A=p.ctx;A.globalCompositeOperation="copy",A.imageSmoothingEnabled=!1,A.drawImage(a,c.x,c.y,c.w,c.h,0,0,c.w,c.h),e.texSubImage2D(e.TEXTURE_2D,0,c.x,h-c.y-c.h,e.RGBA,e.UNSIGNED_BYTE,p.canvas)}else c=null,e.texSubImage2D(e.TEXTURE_2D,0,0,0,e.RGBA,e.UNSIGNED_BYTE,a);return i&&e.generateMipmap(e.TEXTURE_2D),c??null},N=v(),G=v();if(!N.ctx||!G.ctx)return null;const te=12,he=new Map;let we=0;const k=(t,a)=>{const i=v();return i.canvas.width=t,i.canvas.height=a,i},W=(t,a,i,c)=>{const r=`${t}x${a}|${i}x${c}`;let h=he.get(r);if(!h){if(he.size>=te){let n="",E=1/0;for(const[I,Y]of he)Y.used<E&&([n,E]=[I,Y.used]);const A=he.get(n);for(const I of A?[A.back,A.front]:[])I&&(I.canvas.width=I.canvas.height=0);he.delete(n)}he.set(r,h={back:k(t,a),front:null,used:0})}return i&&!h.front&&(h.front=k(i,c)),h.used=++we,h},Te={most:2},x=(t,a)=>{var r,h;const i=t.refraction;if(!i||(r=t.blob)!=null&&r.material||q(i.blurMix??1)<1)return 0;const c=Math.max(0,i.blur??0)*Math.min(1,Math.max(.05,((h=t.tune)==null?void 0:h.frostEdge)??1))*a;return c>0?q(Math.floor(Math.log2(c*.8)-.5),0,Te.most):0},fe=new Map,ve=v();if(!ve.ctx)return null;const V=[],pe=new Map,Ce=.5,Ne=new Set,j=.25,F=2,J=document.createElement("canvas"),Q=J.getContext("2d",{willReadFrequently:!0}),Qe=t=>{if(!Q)return null;const a=Math.max(1,Math.round(t.width*j)),i=Math.max(1,Math.round(t.height*j));return(J.width<a||J.height<i)&&(J.width=Math.max(J.width,a),J.height=Math.max(J.height,i)),Q.globalCompositeOperation="copy",Q.imageSmoothingQuality="high",Q.drawImage(t,0,0,t.width,t.height,0,0,a,i),Q.getImageData(0,0,a,i).data},U=(t,a)=>{if(t.length!==a.length)return!0;for(let i=0;i<t.length;i++)if(Math.abs(t[i]-a[i])>F)return!0;return!1};let $;const Ie=()=>{if($!==void 0)return $;$=null;const t=u(e.FRAGMENT_SHADER,Gn),a=e.createProgram(),i=e.createFramebuffer();return!t||!a||!i||(e.attachShader(a,f),e.attachShader(a,t),e.bindAttribLocation(a,g,"a"),e.linkProgram(a),!e.getProgramParameter(a,e.LINK_STATUS))?null:(e.useProgram(a),e.uniform1i(e.getUniformLocation(a,"uWas"),4),e.uniform1i(e.getUniformLocation(a,"uNext"),5),e.useProgram(d),$={program:a,at:e.getUniformLocation(a,"uMix"),fbo:i,sure:!1})},je=t=>{[t.pic,t.next]=[t.next,t.pic],t.since=0},gt=(t,a,i,c)=>{const r=Ie();if(!r)return je(t);if(e.activeTexture(e.TEXTURE4),e.bindTexture(e.TEXTURE_2D,t.was.tex),e.activeTexture(e.TEXTURE5),e.bindTexture(e.TEXTURE_2D,t.next.tex),e.activeTexture(e.TEXTURE2),y(t.pic,t.w,t.h,!0),e.bindFramebuffer(e.FRAMEBUFFER,r.fbo),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,t.pic.tex,0),!r.sure&&(r.sure=!0,e.checkFramebufferStatus(e.FRAMEBUFFER)!==e.FRAMEBUFFER_COMPLETE))return e.bindFramebuffer(e.FRAMEBUFFER,null),$=null,je(t);e.viewport(0,0,t.w,t.h),e.useProgram(r.program),e.uniform4f(r.at,t.dx,t.dy,a,0),e.drawArrays(e.TRIANGLES,0,3),e.bindFramebuffer(e.FRAMEBUFFER,null),e.useProgram(d),e.viewport(0,0,i,c),e.generateMipmap(e.TEXTURE_2D)},me=400,xt=2e3;let s=!1,w=!1;const P={back:T(!0),front:T(!1)};e.activeTexture(e.TEXTURE3),e.bindTexture(e.TEXTURE_2D,P.front),e.activeTexture(e.TEXTURE0);const z=120,H={reach:48,after:600};e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!0),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),e.uniform1i(e.getUniformLocation(d,"uBack"),0),e.uniform1i(e.getUniformLocation(d,"uFront"),1),e.uniform1i(e.getUniformLocation(d,"uAround"),2);const ne={area:15e4,sigma:5,texel:2.5,most:3};e.uniform1i(e.getUniformLocation(d,"uFrostPic"),3);const ie=e.getUniformLocation(d,"uFrostPass");let $e=0;const K={tex:null,fbo:null,w:0,h:0,broken:!1},At=(t,a)=>{if(K.broken)return!1;if(K.tex&&K.w>=t&&K.h>=a)return!0;const i=Math.max(K.w,t),c=Math.max(K.h,a);return K.tex&&e.deleteTexture(K.tex),K.tex=e.createTexture(),e.activeTexture(e.TEXTURE3),e.bindTexture(e.TEXTURE_2D,K.tex),C(!1),e.texStorage2D(e.TEXTURE_2D,1,e.RGBA8,i,c),K.fbo??(K.fbo=e.createFramebuffer()),e.bindFramebuffer(e.FRAMEBUFFER,K.fbo),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,K.tex,0),K.broken=e.checkFramebufferStatus(e.FRAMEBUFFER)!==e.FRAMEBUFFER_COMPLETE,e.bindFramebuffer(e.FRAMEBUFFER,null),K.w=i,K.h=c,!K.broken},R=new Map,to=t=>(R.has(t)||R.set(t,e.getUniformLocation(d,t)),R.get(t)??null),Ye=[],it=[],Lt=[],S=(t,a,i,c,r)=>{it.push(t),Lt.push(i===void 0?1:c===void 0?2:r===void 0?3:4),Ye.push(a,i??0,c??0,r??0)},Ae=new Map,Ao=()=>{for(let t=0;t<it.length;t++){const a=t*4,i=Ye[a],c=Ye[a+1],r=Ye[a+2],h=Ye[a+3];let n=Ae.get(it[t]);if(n&&n[0]===i&&n[1]===c&&n[2]===r&&n[3]===h)continue;n?[n[0],n[1],n[2],n[3]]=[i,c,r,h]:Ae.set(it[t],n=[i,c,r,h]);const E=to(it[t]);Lt[t]===1?e.uniform1f(E,i):Lt[t]===2?e.uniform2f(E,i,c):Lt[t]===3?e.uniform3f(E,i,c,r):e.uniform4f(E,i,c,r,h)}},Ko=new WeakMap,ft=new Set,oo=window.matchMedia("(prefers-reduced-motion: reduce)");let Ft=!1;const ao=document.createElement("canvas");ao.width=ao.height=1;const Mt=ao.getContext("2d",{willReadFrequently:!0}),no=/^(?:#[0-9a-f]{3,8}|(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([^()]*\)|black|white|transparent)$/i,Nt=new Map,so=t=>{if(!Mt)return[1,1,1,1];const a=no.test(t)&&!/currentcolor/i.test(t),i=a?Nt.get(t):void 0;if(i)return[i[0],i[1],i[2],i[3]];const c=document.createElement("span");c.style.color=t,document.body.appendChild(c);const r=getComputedStyle(c).color;c.remove(),Mt.clearRect(0,0,1,1),Mt.fillStyle=r,Mt.fillRect(0,0,1,1);const[h,n,E,A]=Mt.getImageData(0,0,1,1).data;return a&&(Nt.size>400&&Nt.clear(),Nt.set(t,[h/255,n/255,E/255,A/255])),[h/255,n/255,E/255,A/255]},Re={x:0,y:0,active:!1,moved:!1,mix:0},De={x:0,y:0,over:null,id:-1},We=new Map;let Et=!1;const at=t=>t.canvas.parentElement,Lo=t=>!!t.blob&&Math.abs(De.x-(t.sx-t.bodyX+t.blob.x))<=t.blob.hx&&Math.abs(De.y-(t.sy+t.blob.y))<=t.blob.hy,Fo=(t,a)=>{if((Math.abs(De.x-a.sx)>a.hx||Math.abs(De.y-a.sy)>a.hy)&&!Lo(a))return!1;if(a.free)return!0;const i=at(t);return!!i&&De.over instanceof Node&&i.contains(De.over)&&!i.matches(':disabled, [data-disabled], [aria-disabled="true"]')},Qo=t=>{const a=at(t);for(const[i,c]of We){const r=at(i);if(i!==t&&!c.free&&i.visible&&a&&r&&r!==a&&a.contains(r)&&Fo(i,c))return!1}return!0},No=(t,a,i)=>{const c=We.get(t);if(!c)return!1;const r=c.press||c.key,h=r?Ot.press:0;if(i){const n=c.glow.x!==h;return c.glow.x=h,c.glow.v=0,n}return Bt(c.glow,h,r?{omega:2*Math.PI/Math.max(Ot.rise,.01),zeta:q(1-Ot.riseBounce,.05,1)}:{omega:2*Math.PI/Math.max(Ot.fade,.01),zeta:1},a)},_e=":is([role=option],[role=menuitem],[data-glass-item],[data-glass-pick])",bt=new Map,Ze=(t,a=!1)=>{if(a)return{...Ze(t),...Pn};if(t<=0)return Jo;if(t>=1)return wa;const i={...Jo};for(const c of Object.keys(i))i[c]=rt(Jo[c],wa[c],t);return i},ro=(t,a,i,c,r,h=!1,n=!1)=>{const E=at(t);if(!E)return null;let A=bt.get(t);A||bt.set(t,A={glow:{x:0,v:0},spread:{x:0,v:0},x:0,y:0,hold:0,level:0,small:0,height:0,by:-1,key:!1,choice:!1,halo:!1,brief:!1});const I=E.getBoundingClientRect();A.glow.x<.08&&(A.spread.x=A.spread.v=0),A.x=a===void 0?0:q(a-(I.left+I.width/2),-I.width/2,I.width/2),A.y=i===void 0?0:q(i-(I.top+I.height/2),-I.height/2,I.height/2),A.choice=!!c,A.halo=h,A.brief=n,A.height=(c??r??E).offsetHeight,A.small=c?0:1-zt(2,2.4,(r??E).offsetWidth/Math.max(A.height,1));const Y=Ze(A.small,A.brief);return A.level=Math.min(Math.max(A.glow.x,0)+(c?Y.select:1),Y.stack),A.hold=Y.hold,oe(),A},Zo=(t,a,i)=>{const c=bt.get(t);if(!c)return!1;if(i){const I=c.glow.x!==0;return c.glow.x=c.glow.v=c.spread.x=c.spread.v=c.hold=0,I}const r=c.by!==-1||c.key||c.hold>0,h=c.hold>0;c.hold=Math.max(0,c.hold-a);const n=Ze(c.small,c.brief),E=Bt(c.glow,r?c.level:0,{omega:r?n.riseSpeed:n.fadeSpeed,zeta:1},a),A=Bt(c.spread,r||c.glow.x>.004?1:0,{omega:n.spreadSpeed,zeta:1},a);return h||E||A&&c.glow.x>.004},io=t=>{const a=bt.get(t);if(!a||a.glow.x<=.004)return;const i=Ze(a.small,a.brief),c=Math.max(.5,t.grow??1),r=q(a.spread.x),h=a.choice?i.selectReach+i.selectSpread*r:i.reach+i.spread*r;return{x:a.x/c,y:a.y/c,r:a.height*h,amount:Math.max(0,a.glow.x)*i.amount,blob:1,halo:a.halo?{around:"body",amount:i.halo}:void 0}},wt=new Map,_o=t=>{let a=wt.get(t);return a||wt.set(t,a={x:{x:0,v:0},y:{x:0,v:0},by:null,driftX:0,driftY:0,own:null,moved:"",scaled:""}),a},lt=(t,a)=>{const i=t.getBoundingClientRect();return{x:i.left+i.width/2-a.x.x,y:i.top+i.height/2-a.y.x}},Po=(t,a)=>{a.by=null,t.held=!1},ea=(t,a,i)=>{const c=wt.get(t);if(!c&&t.grow===void 0)return!1;const r=at(t);if(!r)return!1;const h=c??_o(t);h.by&&t.pull!==!0&&Po(t,h);let n=1,E=1,A=!1;if(i)h.x.x=h.x.v=h.y.x=h.y.v=h.driftX=h.driftY=0;else if(h.by||h.x.x!==0||h.y.x!==0||h.x.v!==0||h.y.v!==0||h.driftX!==0||h.driftY!==0){const de=Math.max(r.offsetWidth,1),se=Math.max(r.offsetHeight,1),Me=Math.max(de,se),ce=Me<=Ue.smallUntil;let Be=0,X=0;const D=h.by;if(D){const Oe=lt(r,h),Tt=ce?D.nowX-D.x-(Oe.x-D.cx):D.nowX-q(D.nowX,Oe.x-de/2,Oe.x+de/2),yt=ce?D.nowY-D.y-(Oe.y-D.cy):D.nowY-q(D.nowY,Oe.y-se/2,Oe.y+se/2),Pt=ce?Ue.smallReach+Ue.smallReachPerPx*Me:Math.min(Ue.reachMax,Ue.reach+Ue.reachPerPx*Me);Be=Za(Tt,Pt,Ue.resistance),X=Za(yt,Pt,Ue.resistance),a>0&&(h.driftX+=((Oe.x-D.lastX)/a-h.driftX)*Math.min(1,a*Ue.driftIn),h.driftY+=((Oe.y-D.lastY)/a-h.driftY)*Math.min(1,a*Ue.driftIn)),D.lastX=Oe.x,D.lastY=Oe.y}else h.driftX=Math.abs(h.driftX)<1?0:h.driftX*Math.exp(-a*Ue.driftOut),h.driftY=Math.abs(h.driftY)<1?0:h.driftY*Math.exp(-a*Ue.driftOut);const Fe=D?{omega:2*Math.PI/(Ue.follow+Ue.followPerPx*D.size),zeta:1}:{omega:2*Math.PI/Ue.release,zeta:1-Ue.releaseBounce},Ee=Bt(h.x,Be,Fe,a),Je=Bt(h.y,X,Fe,a),tt=ce?Ue.smallStretchMax:Ue.stretchMax,re=(Oe,Tt,yt)=>Math.min(tt,Ue.stretch*Math.abs(Oe.x)/Tt+Ue.stretchPerSpeed*Math.abs(Oe.v)+Ue.stretchPerDrift*Math.abs(yt)),ae=re(h.x,de,h.driftX),Ke=re(h.y,se,h.driftY);n=(1+ae)/Math.sqrt(1+Ke),E=(1+Ke)/Math.sqrt(1+ae),A=!!D||Ee||Je||h.driftX!==0||h.driftY!==0}const I=Math.abs(h.x.x)>.01||Math.abs(h.y.x)>.01,Y=`${h.x.x.toFixed(3)}px`,L=`${h.y.x.toFixed(3)}px`,M=I?h.own?`calc(${h.own[0]} + ${Y}) calc(${h.own[1]??"0px"} + ${L})`:`${Y} ${L}`:"",m=t.grow??1,_=Math.abs(n-1)<1e-4&&Math.abs(E-1)<1e-4,O=_?m===1?"":m.toFixed(4):`${(m*n).toFixed(5)} ${(m*E).toFixed(5)}`;(M!==h.moved||O!==h.scaled)&&(A=!0),M!==h.moved&&(r.style.translate=h.moved=M),O!==h.scaled&&(r.style.scale=h.scaled=O);const ge=t.pulled??(t.pulled={x:0,y:0,sx:1,sy:1});return ge.x=I?h.x.x:0,ge.y=I?h.y.x:0,ge.sx=_?1:n,ge.sy=_?1:E,A},Oo=t=>{const a=Re.x-t.screenX,i=Re.y-t.screenY,c=Math.hypot(a,i),r=t.cursorLight?Re.mix:0;return{aim:r>0&&c>.5?Math.round(Math.atan2(i,a)*(360/Math.PI))*Math.PI/360:-Math.PI/2,mix:r}},Io=(t,a)=>{const i=a.pointerLight!==!1?q(t.glow.x):0;if(i<=0)return null;const c=.2126*a.surface[0]+.7152*a.surface[1]+.0722*a.surface[2],r=t.onBlob&&t.blob?Math.max(t.blob.hx,t.blob.hy):Math.max(a.hx,a.hy),h=q(Ot.size*2*r,Ot.sizeMin,Math.max(Ot.sizeMin,Ot.sizeMax));return[t.x,t.y,h,i*q(rt(Ot.strengthDark,Ot.strength,zt(.25,.6,c)))]},le=4,ct=Array.from({length:le},(t,a)=>["uNear","uNearShape","uNearTint","uNearLine","uNearLook","uNearShade","uNearMirror","uNearGlow","uNearLight"].map(i=>`${i}[${a}]`)),Ve=Array.from({length:le},(t,a)=>`uNearPair[${a}]`),ze=ct[0].length*4+2,et=t=>{var a;return t.refraction?t.strength*Math.max(0,((a=t.tune)==null?void 0:a.mirror)??1)*q((1-t.refraction.frost)/.4):0},ut=t=>{const a=t.reflection?q(t.reflection.height*xe.reach,xe.reachMin,Math.max(xe.reachMin,xe.reachMax)):0;return{deep:Math.max(.01,xe.depth)*Math.max(1,Math.min(t.hx,t.hy,a||1/0)),reach:et(t)>0&&t.reflection?a:0,soft:Math.max(0,xe.soft)*a}},qe=new Map;let Ut=new Set,_t=!1;const go=(t,a)=>{const i=at(t);if(!i||!a||a.width<2||a.height<2)return null;const c=a.scale&&a.scale>0?a.scale:1,r=Math.max(0,Math.min(a.radius,a.hx-.5,a.hy-.5)),h=a.refraction?(a.band??0)*a.unit:0;return{v:t,m:a,host:i,g:c,sx:a.screenX,sy:a.screenY,x:a.screenX+a.bodyX*c,y:a.screenY,hx:Math.max(a.hx,.5*a.unit)*c,hy:Math.max(a.hy,.5*a.unit)*c,r:r*c,fr:Math.min(Math.max(r,h),Math.max(0,Math.min(a.hx,a.hy)-.5))*c,rest:qo*a.unit*c,du:a.unit*c}},xo=t=>Number.parseInt(getComputedStyle(t).zIndex)||0,nt=(t,a,i,c,r)=>{const h=1/t.du,n=a.m,E=n.refraction,A=n.border?Math.max(0,n.borderWidth??1):0,I=n.border??n.color;r.push((a.x-t.sx)*h,(a.y-t.sy)*h,a.hx*h,a.hy*h),r.push(a.r*h,a.fr*h,Math.max(i*h,.001),Math.max(n.bevel,2)*a.du*h),r.push(n.color[0],n.color[1],n.color[2],E?q(E.frost):0),r.push(I[0],I[1],I[2],A>0?q(n.borderAlpha??1):0),r.push(((E==null?void 0:E.refract)??0)*a.du*h,E?1:0,A*a.g*h,Oo(n).aim),r.push(n.shadow*n.strength,n.shadowSoftness*a.du*h,n.shadowOffset*a.du*h,a.du*h);const Y=ut(n),L=et(t.m);r.push(Y.deep*a.g*h,Y.reach*a.g*h,Y.soft*a.g*h,L>0?et(n)/L:0);const M=n.glow??io(a.v);M?r.push((a.sx+M.x*a.g-t.sx)*h,(a.sy+M.y*a.g-t.sy)*h,M.r*a.g*h,Math.max(0,M.amount)):r.push(0,0,1,0);const m=We.get(a.v),_=m?Io(m,n):null;_?r.push((a.sx+_[0]*a.g-t.sx)*h,(a.sy+_[1]*a.g-t.sy)*h,_[2]*a.g*h,_[3]):r.push(0,0,1,0);const[O,ge]=[xo(t.host),xo(a.host)];r.push((O!==ge?ge>O:t.host.compareDocumentPosition(a.host)&Node.DOCUMENT_POSITION_FOLLOWING)?1:0,c)},vt=t=>{const a=[],i=new Set;for(const n of ft){if(n.button!==!0||!n.visible)continue;i.add(n);let E=t.get(n);E===void 0&&t.set(n,E=n.lens(!1));const A=go(n,E);A&&a.push(A)}Ut=i;const c=new Set,r=new Set,h=new Set;for(const n of a){const E=[];for(const M of a){if(M===n||n.host.contains(M.host)||M.host.contains(n.host))continue;const m=dn(Math.min(n.rest,M.rest));if(m<=0)continue;const _=Math.max(Math.abs(M.x-n.x)-n.hx-M.hx,Math.abs(M.y-n.y)-n.hy-M.hy),O=m*(1-zt(.5,1,_/m));O>.05&&E.push({b:M,gap:_,k:O,join:(1-zt(m/4,m/2,_))*q(eo.light)})}E.sort((M,m)=>M.gap-m.gap);const A=[],I=[];for(const{b:M,k:m,join:_}of E.slice(0,le))nt(n,M,m,_,A),I.push(M.host);const Y=qe.get(n.v);(((Y==null?void 0:Y.length)??0)!==A.length||A.some((M,m)=>M!==Y[m]))&&c.add(n.v),A.length?(qe.set(n.v,A),h.add(n.v)):qe.delete(n.v);const L=n.v.near??[];(L.length!==I.length||I.some(M=>!L.includes(M)))&&(n.v.near=I.length?I:void 0,r.add(n.v))}for(const n of[...qe.keys()])h.has(n)||(qe.delete(n),c.add(n));return{changed:c,regrouped:r}},$t={grain:32,most:.85},wo=(t,a,i,c,r,h)=>{var Me,ce;const n=a.refraction;if(!(n!=null&&n.part)||h||(n.blur??0)>0||(n.radial??0)>0||n.bezel&&n.bezel.depth>0||n.magnify<=-1||a.blob||a.droplet&&a.droplet.r>0||(Me=a.droplets)!=null&&Me.length||t.button===!0&&eo.on&&((ce=qe.get(t))!=null&&ce.length))return null;const E=a.unit,A=n.magnify>=0?1:1/(1+n.magnify),I=Math.max(a.hx,E/2)+2,Y=Math.max(a.hy,E/2)+2,L=Math.abs(n.refract)*(1+.35*Math.abs(n.dispersion))*E,M=Math.max(n.blurCenter,n.blurEdge)+Math.log2(Math.max(E*i/2.27,.001)),m=2**(Math.ceil(Math.max(M,0))+2)+4,_=(Be,X,D)=>{const Fe=Math.max(0,Math.floor(q(Be*i,0,D)-m)),Ee=Math.min(D,Math.ceil(q(X*i,0,D)+m)),Je=Math.min(D,Math.ceil((Ee-Fe)/$t.grain)*$t.grain);return[Math.max(0,Math.min(Fe,D-Je)),Je]},[O,ge]=_(a.cx+Math.min(0,A*(a.bodyX-I))-L,a.cx+Math.max(0,A*(a.bodyX+I))+L,c),[de,se]=_(a.cy-A*Y-L,a.cy+A*Y+L,r);return ge*se<$t.most*c*r?{x:O,y:de,w:ge,h:se}:null},vo=(t,a)=>!t||!!a&&t.x<=a.x&&t.y<=a.y&&t.x+t.w>=a.x+a.w&&t.y+t.h>=a.y+a.h,Pe={pad:3,most:.85},pt=(t,a,i,c,r,h)=>{var Me;if(r||h||t.blob||t.droplet&&t.droplet.r>0||(Me=t.droplets)!=null&&Me.length)return null;const n=t.unit,E=Math.max(t.hx/n,.5),A=Math.max(t.hy/n,.5);let I=E,Y=A,L=A;if(t.shadow*t.strength>0){const ce=t.shadowSoftness,Be=t.shadowOffset;if(!(ce>0)||!Number.isFinite(Be))return null;I=E+1.5*ce,Y=A+Math.max(0,ce-Be,1.5*ce-1.6*Be),L=A+Math.max(0,ce+Be,1.5*ce+1.6*Be)}const M=n*a,m=(t.cx+t.bodyX)/n,_=t.cy/n,O=Math.max(0,Math.floor((m-I)*M)-Pe.pad),ge=Math.min(i,Math.ceil((m+I)*M)+Pe.pad),de=Math.max(0,Math.floor((_-Y)*M)-Pe.pad),se=Math.min(c,Math.ceil((_+L)*M)+Pe.pad);return ge>O&&se>de&&(ge-O)*(se-de)<Pe.most*i*c?{x:O,y:de,w:ge-O,h:se-de}:null},bo=(t,a,i,c,r=!1,h=!1)=>{var Ra,ka,Ca,Ba,Aa,La,Fa,Na,_a,Pa,Oa,Ia;const n=c!==void 0?c:t.lens(a);let E=Ko.get(t);if(E||Ko.set(t,E={sent:[],box:""}),!n||n.width<2||n.height<2){t.ctx.clearRect(0,0,t.canvas.width,t.canvas.height),E.sent.length=0;return}const A=`${n.left}|${n.top}|${n.width}|${n.height}`;if(A!==E.box){E.box=A;const b=t.canvas.style;b.left=`${n.left}px`,b.top=`${n.top}px`,b.width=`${n.width}px`,b.height=`${n.height}px`}const I=Math.min(window.devicePixelRatio||1,2),Y=Math.max(2,Math.round(n.width*I)),L=Math.max(2,Math.round(n.height*I));(t.canvas.width!==Y||t.canvas.height!==L)&&(t.canvas.width=Y,t.canvas.height=L,E.sent.length=0);const M=n.unit,m=n.refraction;let _=!0,O,ge;const de=!!m&&m.paint.length>1,se=x(n,I),Me=m!=null&&m.part?wo(t,n,I,Y,L,se):null;if(m){O=fe.get(t),O||fe.set(t,O={back:{tex:null,w:0,h:0},front:{tex:null,w:0,h:0},w:0,h:0,skip:0,at:0,held:null,near:-1/0});const b=performance.now(),st=O.w===Y&&O.h===L&&O.skip===se,ot=vo(O.held,Me);Re.active&&Math.abs(Re.x-n.screenX)<=n.width/2+H.reach&&Math.abs(Re.y-n.screenY)<=n.height/2+H.reach&&(O.near=b);const mt=h&&b-O.near>H.after;if(_=!i&&st&&ot&&(r||mt||b-O.at<z),!_){const kt=se?Math.max(2,Math.ceil(Y/2**se)):Y,Ct=se?Math.max(2,Math.ceil(L/2**se)):L,Ge=W(kt,Ct,de?Y:0,de?L:0);Ge.back.ctx.setTransform(1,0,0,1,0,0),Ge.back.ctx.clearRect(0,0,kt,Ct),se?Ge.back.ctx.setTransform(kt/n.width,0,0,Ct/n.height,0,0):Ge.back.ctx.setTransform(I,0,0,I,0,0),de&&Ge.front&&(Ge.front.ctx.setTransform(1,0,0,1,0,0),Ge.front.ctx.clearRect(0,0,Y,L),Ge.front.ctx.setTransform(I,0,0,I,0,0)),_=m.paint(Ge.back.ctx,(Ge.front??G).ctx)===!1&&st&&ot,_||(ge=Ge,O.w=Y,O.h=L,O.skip=se,O.at=b)}}Ye.length=it.length=Lt.length=0;const ce=m?q((1-m.frost)/.4):0,Be=n.strength*Math.max(0,((Ra=n.tune)==null?void 0:Ra.mirror)??1)*ce,X=Be>.001?n.reflection:void 0;if(a&&n.reflection&&!X){const b=pe.get(t);b&&(b.due=!0)}let D,Fe=!1,Ee,Je=-1;if(X){let b=pe.get(t);b||(Ie(),pe.set(t,b={pic:{tex:null,w:0,h:0},was:{tex:null,w:0,h:0},next:{tex:null,w:0,h:0},since:0,over:0,even:!1,dx:0,dy:0,glance:null,w:0,h:0,at:0,left:0,top:0,reach:0,due:!0,timer:0,busy:!1})),Ee=b;const st=b,ot=q(X.height*xe.reach,xe.reachMin,Math.max(xe.reachMin,xe.reachMax)),mt=Math.max(2,Math.ceil((n.width+2*ot)*Ce)),kt=Math.max(2,Math.ceil((n.height+2*ot)*Ce)),Ct=performance.now();if((a||X.live&&i||b.w!==mt||b.h!==kt||b.reach!==ot)&&(b.due=!0),!(b.due&&b.w&&t.around==="moving"&&!X.live)){if(b.due&&b.w&&s&&!X.live&&Ct-b.at<xt)b.busy=!0;else if(b.due&&b.w&&Ct-b.at<me)b.timer||(b.timer=window.setTimeout(()=>{st.timer=0,pe.get(t)===st&&(t.repaint=!0,oe())},me-(Ct-b.at)));else if(b.due){b.due=!1,(ve.canvas.width!==mt||ve.canvas.height!==kt)&&(ve.canvas.width=mt,ve.canvas.height=kt);const Ge=ve.ctx;Ge.setTransform(1,0,0,1,0,0),Ge.clearRect(0,0,mt,kt),Ge.setTransform(Ce,0,0,Ce,ot*Ce,ot*Ce),X.paint(Ge,ot),D=b,b.since&&Ct-b.since>=b.over&&je(b);const Da=Math.max(0,X.live?Math.min(xe.fade,me):xe.fade),za=b.pic.tex!==null&&b.w===mt&&b.h===kt&&b.reach===ot,la=Da>0?Qe(ve.canvas):null;za&&la&&b.glance&&U(la,b.glance)&&Ie()?(Fe=!0,b.since=Ct,b.over=Da,b.even=!!X.live,b.dx=(n.left-b.left)*Ce/mt,b.dy=-(n.top-b.top)*Ce/kt):za||(b.since=0),b.glance=la,b.w=mt,b.h=kt,b.at=Ct,b.left=n.left,b.top=n.top,b.reach=ot,V.push(b),_=!1}}if(b.since){_=!1;const Ge=(Ct-b.since)/b.over;Je=Ge>=1?1:b.even?Ge:.5-.5*Math.cos(Math.PI*Ge),Ge<1&&Ne.add(t)}S("uAroundBox",(b.left-n.left-b.reach)/M,(b.top-n.top-b.reach)/M,b.w/Ce/M,b.h/Ce/M),S("uAroundScale",Ce*M),S("uReach",ot/M)}else S("uAroundBox",0,0,1,1),S("uAroundScale",1),S("uReach",0);S("uTextured",m?1:0),S("uRefract",(m==null?void 0:m.refract)??0),S("uMag",(m==null?void 0:m.magnify)??0),S("uDisp",(m==null?void 0:m.dispersion)??0),S("uBlurCenter",(m==null?void 0:m.blurCenter)??0),S("uBlurEdge",(m==null?void 0:m.blurEdge)??0),S("uBlurShift",Math.log2(Math.max(M*I/2.27,.001))),S("uFrost",(m==null?void 0:m.frost)??0),S("uBackSkip",se),S("uFrostBlur",Math.max(0,(m==null?void 0:m.blur)??0)/M),S("uFrostMix",q((m==null?void 0:m.blurMix)??1));const tt=Math.max(0,(m==null?void 0:m.radial)??0);S("uRadial",tt*window.innerWidth/M,tt*window.innerHeight/M);const re=m!=null&&m.bezel&&m.bezel.depth>0?m.bezel:void 0;S("uBezel",re?re.depth/M:0,re?re.bend/M:0,re?q(re.zoom??1,.25,8):1,re?Math.max(0,re.split??0):0),S("uBezelShine",re?q(re.shine??0):0),S("uCssPx",1/M),S("uSize",Y,L),S("uUnit",M*I),S("uDevicePx",1/(M*I)),S("uCenter",n.cx/M,n.cy/M),S("uHalf",Math.max(n.hx/M,.5),Math.max(n.hy/M,.5));const ae=Math.max(0,Math.min(n.radius,n.hx-.5,n.hy-.5)/M);S("uRadius",ae);const Ke=m?re?re.depth/M:n.band??0:0;S("uBand",Ke);const Oe=b=>Math.min(Math.max(b,Ke),Math.max(0,(Math.min(n.hx,n.hy)-.5)/M));S("uFieldRadius",Oe(ae));const[Tt,yt,Pt,Wt]=n.corners?n.corners.map(b=>Math.max(0,Math.min(b,n.hx-.5,n.hy-.5)/M)):[ae,ae,ae,ae];S("uCorners",Tt,yt,Pt,Wt),S("uFieldCorners",Oe(Tt),Oe(yt),Oe(Pt),Oe(Wt)),S("uBodyX",n.bodyX/M),S("uDrop",(((ka=n.droplet)==null?void 0:ka.x)??0)/M,(((Ca=n.droplet)==null?void 0:Ca.r)??0)/M,(((Ba=n.droplet)==null?void 0:Ba.k)??0)/M);const Rt=n.droplets,$o=Rt?Math.min(en.length,Rt.length):0;S("uDropCount",$o);for(let b=0;b<$o;b++)S(en[b],Rt[b].x/M,Rt[b].y/M,Rt[b].r/M,Rt[b].k/M);const ee=n.blob;S("uBlob",((ee==null?void 0:ee.x)??0)/M,((ee==null?void 0:ee.y)??0)/M,((ee==null?void 0:ee.hx)??0)/M,((ee==null?void 0:ee.hy)??0)/M),S("uBlobShape",((ee==null?void 0:ee.r)??0)/M,((ee==null?void 0:ee.k)??0)/M),S("uBlobNeck",(((Aa=ee==null?void 0:ee.neck)==null?void 0:Aa.x)??0)/M,(((La=ee==null?void 0:ee.neck)==null?void 0:La.w)??0)/M),S("uBlobFade",((Fa=ee==null?void 0:ee.fade)==null?void 0:Fa.amount)??0,((Na=ee==null?void 0:ee.fade)==null?void 0:Na.reach)??.5);const Se=ee==null?void 0:ee.material;S("uBlobMat",q((Se==null?void 0:Se.frost)??0),Math.max(0,(Se==null?void 0:Se.blur)??0)/M,Math.max(.05,(Se==null?void 0:Se.bendCurve)??1.6),.35*Math.max(.05,(Se==null?void 0:Se.bendDepth)??1)),S("uBlobLine",Math.max(0,(Se==null?void 0:Se.borderWidth)??0)/M,q((Se==null?void 0:Se.borderAlpha)??0),Se?1:0,q((Se==null?void 0:Se.borderShade)??1));const So=(Se==null?void 0:Se.color)??n.color;S("uBlobLook",So[0],So[1],So[2],Math.max(0,(Se==null?void 0:Se.saturation)??((_a=n.tune)==null?void 0:_a.saturation)??1)),S("uBevel",Math.max(n.bevel,2));const ke=n.tune??{};S("uRim",.55*n.strength*(ke.rim??1)),S("uCaustic",.08*n.strength*(ke.caustic??1)),S("uInner",.1*n.strength*(ke.inner??1)),S("uTopRefl",.3*n.strength*(ke.reflection??1)),S("uTopBase",.02*n.strength*(ke.reflection??1)),S("uRimWidth",Math.max(.05,ke.rimWidth??1)),S("uFresnel",.02*(ke.fresnel??1));const ht=n.reflection?q(n.reflection.height*xe.reach,xe.reachMin,Math.max(xe.reachMin,xe.reachMax)):0,To=Math.max(.01,xe.depth)*Math.max(1,Math.min(n.hx,n.hy,ht||1/0))/M;S("uMirror",q(xe.line)*Be,xe.band*Be,To,q(xe.dim)),S("uSoft",Math.max(0,xe.soft)*ht/M);const Qt=Math.max(xe.near+xe.mid+xe.far,.001);S("uSeen",xe.near/Qt,xe.mid/Qt,xe.far/Qt,Math.max(0,xe.gain)),S("uBounce",Math.max(0,xe.bounce),q(xe.tint)*ce),S("uFall",Math.max(.05,xe.fall)),S("uUnder",Math.max(0,xe.under),Math.max(xe.under+.001,xe.underFull)),S("uBendCurve",Math.max(.05,ke.bendCurve??1.6)),S("uEdgeBand",.35*Math.max(.05,ke.bendDepth??1)),S("uSaturation",Math.max(0,ke.saturation??1)),S("uFrostEdge",Math.max(.05,ke.frostEdge??1)),S("uShadow",n.shadow*n.strength),S("uShadowSoft",n.shadowSoftness),S("uShadowOffset",n.shadowOffset),S("uShadowFlush",n.shadowFlush?1:0),S("uSurface",...n.surface),S("uColor",...n.color),S("uEdgeClear",n.edgeClear),S("uBorder",...n.border??n.color);const Xo=n.outline&&n.outline.alpha>0?Math.max(0,n.outline.width):0;S("uBorderWidth",n.border?(Math.max(0,n.borderWidth??1)+Xo)/M:0),S("uOutline",...((Pa=n.outline)==null?void 0:Pa.color)??n.color,Xo?q(n.outline.alpha):0),S("uOutlineWidth",Xo/M),S("uBorderAlpha",q(n.borderAlpha??1));const{aim:ho,mix:fo}=Oo(n);S("uLightDir",Math.cos(ho),Math.sin(ho)),S("uLightMix",fo);const be=n.glow??io(t);S("uGlow",((be==null?void 0:be.x)??0)/M,((be==null?void 0:be.y)??0)/M,((be==null?void 0:be.r)??0)/M,Math.max(0,(be==null?void 0:be.amount)??0)),S("uGlowHalo",be!=null&&be.halo?be.halo.around==="blob"&&ee?2:1:0,q(((Oa=be==null?void 0:be.halo)==null?void 0:Oa.amount)??0)),S("uGlowBlob",q((be==null?void 0:be.blob)??1));let ue=We.get(t);const po=n.lightOf&&n.lightOf!==t?We.get(n.lightOf):void 0;if(po)ue={...po,x:po.x+po.sx-po.bodyX-n.screenX,y:po.y+po.sy-n.screenY};else if(n.pointerLight!==!1){if(!ue){const st=at(t);ue={glow:{x:0,v:0},x:0,y:0,press:!1,key:!1,free:!!st&&getComputedStyle(st).pointerEvents==="none",sx:0,sy:0,hx:0,hy:0,bodyX:0,blob:null,onBlob:!1},We.set(t,ue)}ue.sx=n.screenX+n.bodyX,ue.sy=n.screenY,ue.hx=n.hx,ue.hy=n.hy,ue.bodyX=n.bodyX,ue.blob=ee?{x:ee.x,y:ee.y,hx:ee.hx,hy:ee.hy}:null;const b=ue.press||De.id!==-1&&Fo(t,ue)&&Qo(t);b!==ue.press&&(Et=!0,b&&(ue.x=De.x-n.screenX,ue.y=De.y-n.screenY,ue.onBlob=Lo(ue)&&(Math.abs(De.x-ue.sx)>ue.hx||Math.abs(De.y-ue.sy)>ue.hy))),ue.press=b}const Wo=ue?Io(ue,n):null;Wo?S("uLight",Wo[0]/M,Wo[1]/M,Wo[2]/M,Wo[3]):S("uLight",0,0,1,0);const Zt=t.button===!0&&eo.on?qe.get(t):void 0,oa=Zt?Math.min(le,Zt.length/ze):0;S("uNearCount",oa),oa&&S("uNearFade",Math.max(.01,eo.lightFade));for(let b=0;b<oa;b++){const st=ct[b];for(let ot=0;ot<st.length;ot++){const mt=b*ze+ot*4;S(st[ot],Zt[mt],Zt[mt+1],Zt[mt+2],Zt[mt+3])}S(Ve[b],Zt[b*ze+ze-2],Zt[b*ze+ze-1])}if(_&&E.sent.length===Ye.length&&Ye.every((b,st)=>b===E.sent[st]))return;E.sent=Ye.slice(),(o.width<Y||o.height<L)&&(o.width=Math.max(o.width,Y),o.height=Math.max(o.height,L)),e.viewport(0,0,Y,L),e.activeTexture(e.TEXTURE0),O&&ge?O.held=B(O.back,ge.back.canvas,!0,Me):e.bindTexture(e.TEXTURE_2D,(O==null?void 0:O.back.tex)??P.back),e.activeTexture(e.TEXTURE1),O&&(ge!=null&&ge.front)&&de?B(O.front,ge.front.canvas,!1):e.bindTexture(e.TEXTURE_2D,de&&(O==null?void 0:O.front.tex)||P.front),D&&Fe?([D.pic,D.was]=[D.was,D.pic],e.activeTexture(e.TEXTURE5),B(D.next,ve.canvas,!0)):D&&(e.activeTexture(D.since?e.TEXTURE5:e.TEXTURE2),B(D.since?D.next:D.pic,ve.canvas,!0)),Ee!=null&&Ee.since&&(Je>=1?je(Ee):gt(Ee,Je,Y,L)),e.activeTexture(e.TEXTURE2),e.bindTexture(e.TEXTURE_2D,(Ee==null?void 0:Ee.pic.tex)||P.back),Ao();const Ea=m&&!(ee!=null&&ee.material)?Math.max(0,m.blur??0)*Math.min(1,Math.max(.05,ke.frostEdge??1))*I:0,Gt=Ea>=ne.sigma&&4*n.hx*n.hy*I*I>=ne.area?Math.min(ne.most,Math.floor(Ea/ne.texel)):0,Sa=Gt>=2?Math.ceil(Y/Gt)+1:0,Ta=Gt>=2?Math.ceil(L/Gt)+1:0;if(Gt>=2&&At(Sa,Ta)){const b=1/(Gt*K.w),st=1/(Gt*K.h);e.activeTexture(e.TEXTURE3),e.bindTexture(e.TEXTURE_2D,P.front),e.bindFramebuffer(e.FRAMEBUFFER,K.fbo),e.invalidateFramebuffer(e.FRAMEBUFFER,[e.COLOR_ATTACHMENT0]),e.viewport(0,0,Sa,Ta),e.uniform4f(ie,1,Gt,b,st),e.drawArrays(e.TRIANGLES,0,3),e.bindFramebuffer(e.FRAMEBUFFER,null),e.viewport(0,0,Y,L),e.bindTexture(e.TEXTURE_2D,K.tex),e.uniform4f(ie,2,Gt,b,st),$e=2}else $e&&(e.uniform4f(ie,0,1,0,0),$e=0);const dt=pt(n,I,Y,L,oa,!!(be!=null&&be.halo));dt&&(e.enable(e.SCISSOR_TEST),e.scissor(dt.x,L-dt.y-dt.h,dt.w,dt.h)),e.drawArrays(e.TRIANGLES,0,3),t.ctx.clearRect(0,0,Y,L),dt?(e.disable(e.SCISSOR_TEST),t.ctx.drawImage(o,dt.x,o.height-L+dt.y,dt.w,dt.h,dt.x,dt.y,dt.w,dt.h)):t.ctx.drawImage(o,0,o.height-L,Y,L,0,0,Y,L),(Ia=t.drawn)==null||Ia.call(t)},Yt=new Set,ye=t=>{let a=!1;for(const i of[...Yt])i(t)?a=!0:Yt.delete(i);return a};let lo=!1,co=0;const ta=t=>{const a=co?Math.min((t-co)/1e3,.03333333333333333):.016666666666666666;co=t,lo=ye(a),lo?requestAnimationFrame(ta):co=0},yo=()=>{lo||!Yt.size||(lo=!0,requestAnimationFrame(ta))};let qt=0,Xt=0;const Do=t=>{if(qt=0,Ft)return;const a=Xt?Math.min((t-Xt)/1e3,1/30):1/60;Xt=t;const i=oo.matches,c=Re.active&&!i?1:0,r=Re.mix;Re.mix+=(c-Re.mix)*Math.min(1,a*6),Math.abs(Re.mix-c)<.002&&(Re.mix=c);const h=Re.moved||Re.mix!==r;Re.moved=!1;let n=Re.mix!==c;s=w||n,ye(a)&&(n=s=!0);const E=[];let A=!1,I=!1,Y=_t;_t=!1;for(const L of ft){const M=L.step(a,i),m=ea(L,a,i),_=M||m,O=No(L,a,i),ge=Zo(L,a,i),de=O||ge;(_||de)&&(n=s=!0);const se=L.button===!0;se&&L.visible!==Ut.has(L)&&(Y=!0);let Me=Ne.delete(L);if(!L.visible)continue;const ce=L.repaint===!0;if(L.around==="changed"){const Be=pe.get(L);Be&&A?I=!0:(L.around=void 0,Be&&(A=Me=Be.due=!0))}if(_||de||L.dirty||ce||h||Me){const Be=!(_||de||L.dirty||ce||h),X=L.dirty;L.dirty=!1,L.repaint=!1;const D=!(_||de||X||ce);se?E.push({v:L,refresh:X,repaint:_||X||ce,kept:Be,lightOnly:D}):bo(L,X,_||X||ce,void 0,Be,D)}}if(E.length||Y){const L=new Map;for(const _ of E)L.set(_.v,_.v.lens(_.refresh));const{changed:M,regrouped:m}=vt(L);for(const _ of E)bo(_.v,_.refresh,_.repaint||m.has(_.v),L.get(_.v),_.kept,_.lightOnly&&!M.has(_.v)&&!m.has(_.v));for(const _ of M)_.visible&&!E.some(O=>O.v===_)&&bo(_,!1,m.has(_),L.get(_))}if(Et&&(n=!0),Et=!1,n)for(const L of V)L.busy=!0;if(V.length=0,w=n,n)oe();else{qt||(Xt=0);let L=!1;for(const[M,m]of pe)m.busy&&(m.busy=!1,m.due=!0,m.at=0,M.repaint=!0,L=!0);L&&oe()}(Ne.size||I)&&oe()},oe=()=>{!qt&&!Ft&&(qt=requestAnimationFrame(Do))},Vt=()=>{for(const t of ft)t.dirty=!0;oe()},St=120,Le={at:0,timer:0,boxes:new Set,beside:new Set},Mo=()=>{const t=St-(performance.now()-Le.at);if(t>1){Le.timer=window.setTimeout(Mo,t);return}Le.timer=0,Le.boxes.clear();let a=!1;for(const i of Le.beside)ft.has(i)&&(i.around="changed",a=!0);Le.beside.clear(),a&&oe()};window.addEventListener("scroll",t=>{const a=t.target instanceof Element?t.target:null;if(!(!a||!pe.size)){if(!Le.boxes.has(a)){Le.boxes.add(a);let i;for(const[c,r]of pe){if(!c.visible||!r.w||Le.beside.has(c)||a.contains(c.canvas))continue;i??(i=a.getBoundingClientRect());const h=c.canvas.getBoundingClientRect();i.right>h.left-r.reach&&i.left<h.right+r.reach&&i.bottom>h.top-r.reach&&i.top<h.bottom+r.reach&&(Le.beside.add(c),c.around="moving")}}Le.at=t.timeStamp,Le.timer||(Le.timer=window.setTimeout(Mo,St))}},{passive:!0,capture:!0}),window.addEventListener("pointermove",t=>{t.pointerType==="mouse"&&(Re.x=t.clientX,Re.y=t.clientY,Re.active=!0,Re.moved=!0,oe())},{passive:!0}),document.documentElement.addEventListener("pointerleave",()=>{Re.active=!1,Re.moved=!0,oe()}),window.addEventListener("pointerdown",t=>{var h;if(t.button!==0||oo.matches||!(t.target instanceof Node)||fa.has(t))return;let a=null,i=null;for(const n of ft){const E=at(n);if(!(n.pull!==!0||!E||!E.contains(t.target)||E.matches(':disabled, [data-disabled], [aria-disabled="true"]'))){if((h=wt.get(n))!=null&&h.by)return;(!i||i.contains(E))&&(a=n,i=E)}}if(!a||!i)return;const c=_o(a);if(!c.moved){const n=getComputedStyle(i).translate;c.own=!n||n==="none"?null:n.split(" ")}const r=lt(i,c);c.by={id:t.pointerId,x:t.clientX,y:t.clientY,nowX:t.clientX,nowY:t.clientY,cx:r.x,cy:r.y,lastX:r.x,lastY:r.y,size:Math.max(i.offsetWidth,i.offsetHeight)},c.driftX=c.driftY=0,a.held=!0,oe()},{passive:!0,capture:!0}),window.addEventListener("pointermove",t=>{var a;for(const i of wt.values())((a=i.by)==null?void 0:a.id)===t.pointerId&&(i.by.nowX=t.clientX,i.by.nowY=t.clientY,oe())},{passive:!0,capture:!0});const zo=t=>{var a;for(const[i,c]of wt)((a=c.by)==null?void 0:a.id)===t.pointerId&&(Po(i,c),oe())};window.addEventListener("pointerup",zo,{passive:!0,capture:!0}),window.addEventListener("pointercancel",zo,{passive:!0,capture:!0});const uo=()=>{Re.moved=!0,oe()};window.addEventListener("pointermove",t=>{t.pointerId===De.id&&(De.x=t.clientX,De.y=t.clientY,De.over=t.target,uo())},{passive:!0,capture:!0}),window.addEventListener("pointerdown",t=>{t.button!==0||fa.has(t)||(De.x=t.clientX,De.y=t.clientY,De.over=t.target,De.id=t.pointerId,uo())},{passive:!0,capture:!0});const Jt=t=>{if(t.pointerId===De.id){De.id=-1;for(const a of We.values())a.press=!1;uo()}};window.addEventListener("pointerup",Jt,{passive:!0,capture:!0}),window.addEventListener("pointercancel",Jt,{passive:!0,capture:!0}),window.addEventListener("pointerdown",t=>{if(t.button!==0||fa.has(t)||!(t.target instanceof Node))return;const a=t.target instanceof Element?t.target.closest(_e):null,i=a&&!a.matches('[data-disabled], [aria-disabled="true"]')?a:null;let c=null,r=null;for(const n of ft){const E=at(n);!E||E.matches(':disabled, [data-disabled], [aria-disabled="true"]')||(n.button===!0?!(n.pressArea??E).contains(t.target):!i||n.choices===!1||!n.visible||!E.contains(i))||(!r||r.contains(E))&&(c=n,r=E)}const h=c&&ro(c,t.clientX,t.clientY,c.button===!0?void 0:i??void 0);h&&(h.by=t.pointerId)},{passive:!0,capture:!0});const Kt=t=>{for(const a of bt.values())a.by===t.pointerId&&(a.by=-1,oe())};window.addEventListener("pointerup",Kt,{passive:!0,capture:!0}),window.addEventListener("pointercancel",Kt,{passive:!0,capture:!0});const Uo=t=>{if(t.key!==" "&&t.key!=="Enter")return;const a=t.type==="keydown";if(a&&t.repeat)return;if(!a){for(const E of bt.values())E.key=!1;return oe()}const i=document.activeElement;if(!i)return;const c=i.closest(_e),r=c&&!c.matches('[data-disabled], [aria-disabled="true"]')?c:null;let h=null,n=null;for(const E of ft){const A=at(E);if(!(!A||A.matches(':disabled, [data-disabled], [aria-disabled="true"]')))if(E.button===!0){if(!i.contains(E.canvas))continue;const I=ro(E);I&&(I.key=!0)}else r&&E.choices!==!1&&E.visible&&A.contains(r)&&(!n||n.contains(A))&&(h=E,n=A)}if(h&&r){const E=r.getBoundingClientRect(),A=ro(h,E.left+E.width/2,E.top+E.height/2,r);A&&(A.key=!0)}oe()};window.addEventListener("keydown",Uo,!0),window.addEventListener("keyup",Uo,!0),window.addEventListener("focusout",()=>{for(const t of bt.values())t.key=!1;oe()},!0);const Eo=t=>{if(t.key!==" "&&t.key!=="Enter")return;const a=t.type==="keydown";if(a&&t.repeat)return;const i=document.activeElement;for(const[c,r]of We){const h=a&&!r.free&&!!i&&i.contains(c.canvas);h&&!r.key&&!r.press&&(r.x=r.bodyX,r.y=0),r.key=h}oe()};return window.addEventListener("keydown",Eo,!0),window.addEventListener("keyup",Eo,!0),window.addEventListener("focusout",()=>{for(const t of We.values())t.key=!1;oe()},!0),new MutationObserver(Vt).observe(document.documentElement,{attributes:!0,attributeFilter:["class","data-theme","style"]}),new MutationObserver(Vt).observe(document.body,{attributes:!0,attributeFilter:["data-theme"],subtree:!0}),window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change",Vt),window.addEventListener("resize",Vt,{passive:!0}),o.addEventListener("webglcontextlost",()=>{Ft=!0;for(const t of ft)t.lost(),t.ctx.clearRect(0,0,t.canvas.width,t.canvas.height);for(const[t,a]of wt){const i=at(t);t.held=!1,i&&a.moved&&(i.style.translate=""),i&&a.scaled&&(i.style.scale="")}wt.clear(),yo(),ra=void 0}),{add:t=>{ft.add(t),_t=!0,oe()},remove:t=>{ft.delete(t),We.delete(t),bt.delete(t),t.button===!0&&(_t=!0,oe()),qe.delete(t),Ut.delete(t),t.near=void 0;const a=wt.get(t);if(a){wt.delete(t),t.held=!1;const r=at(t);r&&a.moved&&(r.style.translate=""),r&&a.scaled&&(r.style.scale="")}const i=pe.get(t);i&&(pe.delete(t),Ne.delete(t),clearTimeout(i.timer),e.deleteTexture(i.pic.tex),e.deleteTexture(i.was.tex),e.deleteTexture(i.next.tex));const c=fe.get(t);c&&(fe.delete(t),e.deleteTexture(c.back.tex),e.deleteTexture(c.front.tex))},wake:oe,light:(t,a)=>{t.button===!0||a!=null&&a.press?ro(t,void 0,void 0,void 0,a==null?void 0:a.on,(a==null?void 0:a.press)===!0&&t.button!==!0,a==null?void 0:a.brief):ro(t,void 0,void 0,(a==null?void 0:a.on)??at(t)??void 0,void 0,!1,a==null?void 0:a.brief)},lit:t=>{var a,i;return(((a=bt.get(t))==null?void 0:a.glow.x)??0)>.004||(((i=We.get(t))==null?void 0:i.glow.x)??0)>.004},drive:t=>(Yt.add(t),Ft?yo():oe(),()=>void Yt.delete(t)),resolveColor:so}}let ra;function fn(){return typeof window>"u"?null:(ra===void 0&&(ra=jn()),ra)}const tn=1.08,Yn=1.04,on=.08,qn=6,Vn=.25,va=new WeakMap,es=o=>{var e;return(e=va.get(o))==null?void 0:e()},an=.16,nn=.15,sa={x:24,y:20},Yo={amount:.5,in:30,out:5,even:4,back:12},ia={after:120,apart:50};let sn=0,pn=0;function Jn(o,e){const u=()=>{const f=Math.max(sn,pn+ia.after)-performance.now();if(f>0)return o(window.setTimeout(u,f));sn=performance.now()+ia.apart,o(0),e()};o(window.setTimeout(u,ia.after))}const pa=24,ma=128,Kn=`
${zn}
/* Layered, so a utility class on the host (absolute, fixed) still wins over relative. */
@layer components{:where([data-glass-host]){position:relative;isolation:isolate}}
/* Unlayered on purpose: once the glass draws, it must beat the host's own fill utilities. */
/* No grey flash on a tap: the glass answers the press itself. */
[data-glass-host],[data-glass-anchor]{-webkit-tap-highlight-color:transparent}
[data-glass-host][data-glass-ready]{background:transparent!important;border-color:transparent!important;box-shadow:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
@keyframes glass-marquee{to{transform:translateX(-50%)}}
[data-glass-marquee]{animation:glass-marquee var(--glass-marquee-duration,5s) linear infinite}
/* Swapped labels and icons rise from a soft blur; a check draws itself in. */
@keyframes glass-in{from{opacity:0;filter:blur(3px);transform:translateY(4px)}}
[data-glass-in]{animation:glass-in var(--glass-swap-time,.38s) var(--glass-swap-ease,cubic-bezier(.2,.8,.2,1)) both}
/* What a button says changes letter by letter, each letter out of a blur and the dark (GlassSwap). */
@keyframes glass-letter{from{opacity:0;filter:blur(10px) brightness(0)}}
[data-glass-letter]{animation:glass-letter var(--glass-letter-time,.4s) var(--glass-letter-ease,ease-out) both;animation-delay:calc(var(--glass-c,0) * .01s)}
@keyframes glass-draw{from{stroke-dashoffset:25}}
[data-glass-draw]{stroke-dasharray:25;animation:glass-draw .42s cubic-bezier(.65,0,.35,1) .12s both}
@keyframes glass-spin{to{transform:rotate(1turn)}}
[data-glass-spin]{animation:glass-spin .8s linear infinite}
[data-glass-ready] [data-glass-fallback]{visibility:hidden}
/* A hidden fallback stops moving too. Its marquee ran on unseen, on the main thread, and made the browser work out the page's layers again on every frame of anything else on the page. */
[data-glass-ready] [data-glass-fallback] [data-glass-marquee]{animation:none}
/* Reduced motion keeps what is not movement: a swap fades, a spinner breathes instead of turning. */
@keyframes glass-fade{from{opacity:0}}
@keyframes glass-breathe{50%{opacity:.35}}
@media (prefers-reduced-motion:reduce){[data-glass-marquee],[data-glass-draw]{animation:none}[data-glass-in],[data-glass-letter]{animation:glass-fade .15s ease-out both}[data-glass-spin]{animation:glass-breathe 1.6s ease-in-out infinite}}
`;function ba(o,e){if(Object.is(o,e))return!0;if(Array.isArray(o)&&Array.isArray(e))return o.length===e.length&&o.every((l,d)=>ba(l,e[d]));if(!He.isValidElement(o)||!He.isValidElement(e)||o.type!==e.type||o.key!==e.key)return!1;const u=o.props,f=e.props;for(const l of new Set([...Object.keys(u),...Object.keys(f)])){const d=u[l],g=f[l];if(l==="children"){if(!ba(d,g))return!1}else if((l==="icon"||(d===null||typeof d!="object")&&typeof d!="function"||(g===null||typeof g!="object")&&typeof g!="function")&&!Object.is(d,g)&&!(typeof d=="function"&&typeof g=="function"))return!1}return!0}function ts(o){return He.useSyncExternalStore(In,()=>Dn(o),()=>o??"default")}function Qn({children:o}){const[e,u]=He.useState({look:o,turn:0}),f=Array.isArray(o);if(!f&&!ba(e.look,o)&&u({look:o,turn:e.turn+1}),f)return Xe.jsx(Xe.Fragment,{children:o.map((l,d)=>Xe.jsx(Qn,{children:l},d))});if(e.turn===0||o===null||o===void 0||typeof o=="boolean")return Xe.jsx(Xe.Fragment,{children:o});if(typeof o=="string"||typeof o=="number"){const l=String(o);return Xe.jsxs(Xe.Fragment,{children:[Xe.jsx("span",{"aria-hidden":!0,children:Array.from(l,(d,g)=>Xe.jsx("span",{"data-glass-letter":"",style:{"--glass-c":g},children:d},g))},e.turn),Xe.jsx("span",{className:"sr-only",children:l})]})}return Xe.jsx("span",{"data-glass-in":"",style:{display:"inline-flex"},children:o},e.turn)}const ga="duration-[320ms] ease-[cubic-bezier(0.4,0,0.6,1)] motion-reduce:transition-none";function os({word:o,shown:e,keep:u=!1,children:f}){const l=He.useRef(null),d=He.useRef(null),[g,v]=He.useState();if(He.useLayoutEffect(()=>{const p=l.current,y=d.current;if(!p)return;const B=()=>{const G=parseFloat(getComputedStyle(p).width),te=y?parseFloat(getComputedStyle(y).width):0;G>0&&(te>0||!y)&&v(he=>he&&he.word===G&&he.icon===te?he:{word:G,icon:te})};B();const N=new ResizeObserver(B);return N.observe(p),y&&N.observe(y),()=>N.disconnect()},[u]),u){const p=`max(var(--glass-open, 0), ${e?1:0})`;return Xe.jsxs("span",{className:"inline-flex items-center",children:[f,Xe.jsx("span",{"aria-hidden":!e,className:`block overflow-hidden [interpolate-size:numeric-only] transition-[width,opacity] ${ga}`,style:g?{width:`calc(${g.word}px * ${p})`,opacity:p}:{maxWidth:`calc(999px * ${p})`,opacity:p},children:Xe.jsx("span",{ref:l,className:"block w-max ps-[var(--glass-gap,0.5em)] whitespace-nowrap",children:o})})]})}const C=g||e?"":"w-0",T=`col-start-1 row-start-1 transition-opacity ${ga}`;return Xe.jsxs("span",{className:`relative grid items-center overflow-hidden [interpolate-size:numeric-only] transition-[width] ${ga}`,style:{width:g&&(e?g.word:g.icon)},children:[Xe.jsx("span",{"aria-hidden":!e,className:`block ${T} ${C}`,style:{opacity:e?1:0},children:Xe.jsx("span",{ref:l,className:"block w-max whitespace-nowrap",children:o})}),Xe.jsx("span",{ref:d,"aria-hidden":e,className:`flex w-max items-center justify-self-start ${T}`,style:{opacity:e?0:1},children:f})]})}const xa=new WeakSet;function as(o){const e=fn();if(!e||xa.has(o))return;xa.add(o);const u=new Map;let f=0;e.drive(l=>{let d=!1;const g=o.querySelectorAll("[data-glass-host]");for(const v of o.matches("[data-glass-host]")?[o,...g]:g){const C=v.getBoundingClientRect(),T=`${C.left.toFixed(2)}|${C.top.toFixed(2)}|${C.width.toFixed(2)}|${C.height.toFixed(2)}`;T!==u.get(v)&&(u.set(v,T),v.dispatchEvent(new Event("glass-measure")),d=!0)}return f=d?0:f+l,f<.25&&o.isConnected?!0:(xa.delete(o),!1)})}function Zn(){return Xe.jsx("style",{href:"liquid-glass",precedence:"default",children:Kn})}function ns({material:o="clear",droplet:e="none",tint:u=.6,blur:f=0,backdrop:l,live:d=!1,slack:g=0,except:v,trigger:C,disabled:T=!1,swell:p=!0,pulse:y,pulseHold:B,pull:N=!0,restHeight:G,optics:te}){const he=He.useRef(null),we=He.useRef(e);we.current=e;const k=Math.max(0,typeof g=="number"?g:g.x??0),W=Math.max(0,typeof g=="number"?g:g.y??0),Te=typeof g=="object"&&!!g.fixedWidth,x=He.useRef({tint:u,blur:f,optics:te,restHeight:G});x.current={tint:u,blur:f,optics:te,restHeight:G};const fe=He.useRef(null);He.useEffect(()=>{var j;return(j=fe.current)==null?void 0:j.call(fe)},[e,u,f,te,G]);const ve=He.useRef(null),V=He.useRef(B);V.current=B;const pe=He.useRef(null),Ce=He.useRef(e);He.useEffect(()=>{var F;const j=Ce.current;Ce.current=e,j!==e&&j!=="none"&&e!=="none"&&((F=pe.current)==null||F.call(pe))},[e]);const Ne=He.useRef(y);return He.useEffect(()=>{var j;Object.is(Ne.current,y)||(Ne.current=y,(j=ve.current)==null||j.call(ve))},[y]),He.useEffect(()=>{const j=he.current,F=j==null?void 0:j.parentElement,J=j==null?void 0:j.getContext("2d"),Q=T?null:fn();if(!j||!F||!J||!Q)return;const Qe=o==="clear";let U=0,$=0,Ie=!1,je=null,gt=null,me=[1,1,1],xt=[[1,1,1],[1,1,1]],s=null,w=1,P=null,z=!1,H=1,ne=!1,ie=!1,$e=!1,K=!1,At=!1;const R={canvas:document.createElement("canvas"),ctx:null,key:"",at:0,stale:!0,fill:"",size:"",lx:0,ly:0,sx:0,sy:0,pinned:[],painted:[],pins:[],rigid:!1,ex:0,ey:0,a:1,d:1,e:0,f:0,box:{left:0,top:0,right:0,bottom:0},read:"",scrolled:!1,timer:0,near:void 0},to={x:0,v:0},Ye={x:0,v:0},it={x:0,v:0},Lt={x:1,v:0},S={x:0,v:0};let Ae=[];const Ao=[],Ko=(le,ct,Ve,ze)=>{const et=`${ct.toFixed(1)}|${Ve.toFixed(3)}|${ze.toFixed(3)}`;if(Ao[le]===et)return;Ao[le]=et;const ut=Ae[le].el.style;ut.setProperty("--glass-drop-x",`${ct.toFixed(1)}px`),ut.setProperty("--glass-drop-size",Ve.toFixed(3)),ut.setProperty("--glass-drop-out",ze.toFixed(3))};let ft=0,oo=0,Ft=0,ao=0;const Mt=[];let no=0,Nt=0,so=0,Re=!1;const De=()=>{Re=!1,K?(Ye.v+=sa.x,it.v+=sa.y):so=an};let We=0,Et=0,at="",Lo="",Fo="";const Qo=le=>{at!==le&&(at=le,le?F.style.setProperty("--glass-bend",le):F.style.removeProperty("--glass-bend"))},No=()=>1+2*qn/Math.max(U,1),_e={canvas:j,ctx:J,dirty:!0,visible:!1,button:p,pull:N&&p,grow:1,step:(le,ct)=>{if(ct){to.x=Ye.x=it.x=to.v=Ye.v=it.v=0,S.x=Ie&&we.current==="apart"?1:0,S.v=0;for(const Pe of Mt)Pe.x=S.x,Pe.v=0;return no=S.x?0:1,Et=K?1:0,Nt=so=We=0,Re=!1,Qo(""),Lt.x=1,_e.grow=1,H!==1&&(_e.dirty=!0),H=1,!1}const Ve=Nt>0;Nt=Math.max(0,Nt-le);const ze=so>0;so=Math.max(0,so-le);const et=K||Ve||ze?1:0,ut=$e||p&&_e.held===!0||Ve,qe=ut?Math.min(tn,No()):et?Math.min(Yn,No()):1,Ut=Bt(to,ut?1:0,It.press,le),_t=Bt(Ye,et,It.hoverX,le),go=Bt(it,et,It.hoverY,le),xo=Bt(Lt,qe,It.press,le),nt=we.current==="apart"&&_e.visible&&!$e,vt=Ae.length>0;let $t=Ie?Bt(S,nt?1:0,vt?nt?It.budBody:It.budIn:nt?It.dropletOut:It.dropletIn,le):!1;ao=vt&&nt?ao+le:0;for(let Pe=0;Pe<Ae.length;Pe++){const pt=nt&&ao>=Dt.wait+(Pe?Dt.lead+(Pe-1)*Dt.stagger:0);(Bt(Mt[Pe]??(Mt[Pe]={x:0,v:0}),pt?1:0,pt?It.budOut:It.budIn,le)||nt&&!pt)&&($t=!0)}no=q(no+(nt?-1:1)*le*12),Re&&(nt||S.x<nn)&&De(),We=q(We+((Ve?1:0)-We)*Math.min(1,le*(Ve?Yo.in:Yo.out))),!Ve&&We<.004&&(We=0),Et=q(Et+(et-Et)*Math.min(1,le*(et>Et?Yo.even:Yo.back)));const wo=We*Yo.amount*2*on;Qo(We?`${(1+wo*(Ye.x-Et)*$/Math.max(U,1)).toFixed(4)} ${(1+wo*(it.x-Et)).toFixed(4)}`:""),_e.grow=Lt.x;const vo=1-H>.004;return H=vo?H+(1-H)*Math.min(1,le*14):1,Ut||_t||go||xo||$t||Ve||ze||Re||We>0||vo||Qe&&d&&_e.visible},lens:le=>{var I,Y,L,M;if(le){U=F.offsetWidth,$=F.offsetHeight;const m=getComputedStyle(F),_=X=>X.endsWith("%")?Math.min(U,$)*parseFloat(X)/100:parseFloat(X)||0,O=_(m.borderTopLeftRadius);je=O>=Math.min(U,$)/2-.5?null:O;const ge=[O,_(m.borderTopRightRadius),_(m.borderBottomRightRadius),_(m.borderBottomLeftRadius)];gt=je!==null&&ge.some(X=>Math.abs(X-O)>.01)?ge:null;const de=Ie,se=we.current==="none"?[]:[...F.children].filter(X=>X.hasAttribute("data-glass-drop"));Ie=se.length>0;const Me=se.length===1?se[0].dataset.glassDrop:"",ce=Me==="above"||Me==="beside";Ae=se.length>1||ce?se.map(X=>({x:X.offsetLeft+F.clientLeft+X.offsetWidth/2-U/2,y:X.offsetTop+F.clientTop+X.offsetHeight/2-$/2,r:X.offsetWidth/2,el:X})).sort((X,D)=>X.x-D.x).slice(0,4):[],Ao.length=0,ft=Ae.length>1?Math.max(0,U/2-(Ae[0].x-Ae[0].r-Math.max(0,Ae[1].x-Ae[1].r-Ae[0].x-Ae[0].r))):0,oo=Me==="above"?Math.max(0,-$/2-(Ae[0].y-Ae[0].r)):0,Ft=Me!=="beside"?0:Ae[0].x<0?-Math.max(0,-U/2-(Ae[0].x-Ae[0].r)):Math.max(0,Ae[0].x+Ae[0].r-U/2),Ie!==de&&Q.wake();const Be=Q.resolveColor(Xn(F.parentElement));if(me=[Be[0],Be[1],Be[2]],Qe){const X=x.current.optics,D=.2126*me[0]+.7152*me[1]+.0722*me[2],Fe=(X==null?void 0:X.tintColor)||getComputedStyle(F).getPropertyValue("--glass-tint").trim()||(D>.5?"":((I=X==null?void 0:X.dark)==null?void 0:I.tintColor)??""),Ee=Fe?Q.resolveColor(Fe):null,Je=Ee?[Ee[0],Ee[1],Ee[2]]:D>.5?[1,1,1]:[0,0,0],tt=.2126*Je[0]+.7152*Je[1]+.0722*Je[2]>.5?"light":"dark";F.dataset.glassTone!==tt&&(F.dataset.glassTone=tt),z=tt==="dark",xt=[Je,Je];const re=z?{...X,...X==null?void 0:X.dark}:X,ae=re!=null&&re.borderColor&&(re.borderAlpha??0)>0?Q.resolveColor(re.borderColor):null;s=ae?[[ae[0],ae[1],ae[2]],[ae[0],ae[1],ae[2]]]:null,w=ae?q(((re==null?void 0:re.borderAlpha)??0)*ae[3]):1;const Ke=((re==null?void 0:re.outlineAlpha)??0)>0?Q.resolveColor((re==null?void 0:re.outlineColor)||"#000000"):null;P=Ke?{color:[Ke[0],Ke[1],Ke[2]],alpha:q(((re==null?void 0:re.outlineAlpha)??0)*Ke[3])}:null,H=1,ie=!0}else{const X="glassReady"in F.dataset,D=F.style.transition;F.style.transition="none",X&&delete F.dataset.glassReady;const Fe=getComputedStyle(F),Ee=Q.resolveColor(Fe.backgroundColor),Je=Fe.borderTopStyle==="solid"&&parseFloat(Fe.borderTopWidth)||0,tt=Q.resolveColor(Fe.borderTopColor),re=Fe.backgroundImage!=="none"||Fe.borderTopStyle!=="solid"&&Fe.borderTopStyle!=="none";X&&(F.dataset.glassReady="",getComputedStyle(F).backgroundColor),F.style.transition=D;const ae=Co(me,[Ee[0],Ee[1],Ee[2]],Ee[3]),Ke=Je>0&&tt[3]>.02?Co(ae,[tt[0],tt[1],tt[2]],tt[3]):null;ne=re||Ee[3]<.02&&!Ke;const Oe=ie?Co(xt[0],xt[1],H):ae,Tt=ie&&s?Co(s[0],s[1],H):Ke??ae,yt=ie&&(Oe.some((Pt,Wt)=>Math.abs(Pt-ae[Wt])>.004)||!!s!=!!Ke);xt=[Oe,ae],s=Ke?[Tt,Ke]:null,H=yt?0:1,ie=!0,yt&&Q.wake()}}if(U<2||$<2)return null;if(ne)return At&&(At=!1,delete F.dataset.glassReady),null;const ct=q(to.x,-.12,1.15),Ve=Math.max(.5,Lt.x),ze=rt(1,Math.min(tn,No()),ct)/Ve,et=$*on/Ve,ut=Ae.length>0,qe=Ie?q(S.x,0,ut?1.2:1.06):0,Ut=ut?ft*qe:$*(1+Vn)*qe,_t=oo*(1-qe),go=Math.abs(Ft)*(1-qe),xo=Math.sign(Ft),nt=Math.max(1,x.current.restHeight??$),vt=$/2*ze+et*it.x,$t=(U/2-$/2)*ze+et*rt(Ye.x-it.x,Ye.x*.5,zt(0,.15,qe)),wo=ut?Math.ceil((Ae[Ae.length-1].x-(U/2-ft))*Dt.overshoot)+2:0,vo=Math.max(U/2*ze+et*Ye.x,!ut&&qe>.001?$t+vt:0),Pe=((Y=_e.pulled)==null?void 0:Y.sx)??1,pt=((L=_e.pulled)==null?void 0:L.sy)??1,bo=Pe===1&&pt===1?0:Math.max(U,$)<=Ue.smallUntil?Ue.smallStretchMax:Ue.stretchMax,Yt=p?Math.ceil(dn($)/4)+3:0,ye=x.current.optics,lo=((ye==null?void 0:ye.shadow)??1)>0,co=(p?34:34*.6)*Math.max(.05,(ye==null?void 0:ye.shadowSoftness)??1)*1.5,ta=((p?22:22*.5)*Math.max(0,(ye==null?void 0:ye.shadowOffset)??1)*1.6+co)/qo,yo=lo&&((ye==null?void 0:ye.shadowSoftness)??1)>1?Math.ceil(nt*co/qo)+8:0,qt=(ye==null?void 0:ye.bendMode)!=="bezel"?0:ye.bendDepth===void 0?Math.min(.3*Math.min(U,$),36):q(ye.bendDepth)*Math.min(U,$)/2,Xt=qt>0?{depth:qt,bend:((ye==null?void 0:ye.refraction)??2)*.5*qt,zoom:ye==null?void 0:ye.zoom,split:.2*Math.max(0,(ye==null?void 0:ye.dispersion)??.6),shine:ye==null?void 0:ye.rimShine}:void 0,Do=Xt&&Xt.bend<0?Math.ceil(-Xt.bend)+2:0,oe=Math.max(8,Math.ceil(vo*(1+bo)-U/2+2),Yt,wo,yo,Do,Ft?Math.ceil(Math.abs(Ft))+10:0),Vt=Math.max(10,Math.ceil(vt*(1+bo)-$/2+2),Yt,Math.ceil(yo/3),Do,oo?Math.ceil(oo)+10:0),St=Math.max(lo?Math.round(nt*Math.max(.8,ta+.08)+4)+(yo?8:0):Vt,Do),Le=Vt+(k>0||W>0?(pa-(Math.ceil($)+Vt+St)%pa)%pa:0),Mo=k>0&&!Te?(ma-(Math.ceil(U)+2*oe)%ma)%ma:0,zo=`${oe+U/2}px ${Le+$/2}px`,uo=Pe===1&&pt===1?"":`${(1/Pe).toFixed(6)} ${(1/pt).toFixed(6)}`;(uo!==Lo||uo&&zo!==Fo)&&(j.style.transformOrigin=Fo=zo,j.style.scale=Lo=uo);const Jt=F.getBoundingClientRect(),Kt=q(to.x),Uo=nt/qo,Eo=rt(qo*.42,62,Kt),t=je===null?999:je*(vt/($/2)),a=gt?gt.map(m=>m*(vt/($/2))):void 0,{tint:i,blur:c,optics:r}=x.current,h=Math.max(q((r==null?void 0:r.light)??1,0,3),1e-4),n=$*.34*pt*zt(0,.15,qe)*(1-zt(.8,1,qe)),E=Math.hypot(vt*pt,Ut*ze*Pe/2)-vt*pt,A=ut?Ae.flatMap((m,_)=>{var Me;const O=Math.min(((Me=Mt[_])==null?void 0:Me.x)??0,1+Dt.overshoot),ge=rt(Dt.seed,1,zt(0,Math.min(1,Dt.grown+_*Dt.grownStep),O)),de=rt(rt(Ae[0].x,m.x,q(Dt.from)),m.x,O);if(Ko(_,de-m.x,ge,q(O)),O<=.001)return[];const se=nt*Dt.softness*zt(0,.15,O)*(1-zt(.8,1,O));return[{x:de,y:m.y+_t/2,r:m.r*ge,k:se*(1-.6*no)}]}):void 0;return{left:-oe-F.clientLeft,top:-Le-F.clientTop,width:U+2*oe+Mo,height:$+Le+St,unit:Uo,cx:oe+U/2,cy:Le+$/2-_t/2,hx:((U/2-Ut/2)*ze+et*Ye.x)*Pe+go/2,hy:vt*pt+_t/2,radius:t,corners:a,bodyX:-Ut/2*ze*Pe+xo*go/2,droplets:A,droplet:!ut&&qe>.001?{x:$t*Pe,r:vt*pt,k:rt(n,Math.min(n,4*E),no)}:void 0,bevel:(je===null?Eo:Math.min(Eo,t/Uo*1.2))*Math.max(.05,(r==null?void 0:r.bevel)??1),band:je===null||Ie?void 0:Eo*.35*Math.max(.05,(r==null?void 0:r.bendDepth)??1),shadow:.12*rt(.55,1,Kt)*Math.max(0,(r==null?void 0:r.shadow)??1)/h,shadowSoftness:34*rt(.6,1,Kt)*Math.max(.05,(r==null?void 0:r.shadowSoftness)??1),shadowOffset:22*rt(.5,1,Kt)*Math.max(0,(r==null?void 0:r.shadowOffset)??1),shadowFlush:r==null?void 0:r.shadowFlush,strength:h,tune:r&&{rim:r.rim,rimWidth:r.rimWidth,fresnel:r.fresnel,inner:r.inner,reflection:r.reflection,caustic:r.caustic,mirror:r.mirror,bendCurve:r.bendCurve,bendDepth:r.bendDepth,saturation:r.saturation,frostEdge:r.frostEdge},color:Co(xt[0],xt[1],H),border:s?Co(s[0],s[1],H):void 0,borderAlpha:Qe?w:void 0,borderWidth:Qe?r==null?void 0:r.borderWidth:void 0,outline:Qe&&P?{...P,width:Math.max(0,(r==null?void 0:r.outlineWidth)??1)}:void 0,surface:me,edgeClear:.2,cursorLight:(r==null?void 0:r.cursorLight)??!0,pointerLight:!0,reflection:Qe?{height:nt,live:d,paint:(m,_)=>{const O=F.getBoundingClientRect(),ge={left:O.left+(O.width-U)/2-oe,top:O.top+(O.height-$)/2-Le,width:U+2*oe+Mo,height:$+Le+St};_n(m,(l?F.closest(l):null)??document.body,ge,_,{skip:de=>de===F||de.hasAttribute("data-glass-skip")||!!v&&de.matches(v),onStale:Ze})}}:void 0,refraction:Qe?{paint:m=>{m.translate(oe,Le);const _=Un(me),O=_!==R.fill;R.fill=_,m.fillStyle=_,m.fillRect(-oe,-Le,U+2*oe+Mo,$+Le+St);const ge=(l?F.closest(l):null)??document.body,de=F.getBoundingClientRect(),se=de.left+(de.width-U)/2,Me=de.top+(de.height-$)/2,ce=m.canvas,Be=`${ce.width}:${ce.height}:${Math.round(se*2)}:${Math.round(Me*2)}:${Math.round(scrollX)}:${Math.round(scrollY)}`,X=performance.now();R.ctx||(R.ctx=R.canvas.getContext("2d"));const D={left:se-oe,top:Me-Le,right:se+U+oe,bottom:Me+$+St},Fe=se-R.lx+scrollX-R.sx,Ee=Me-R.ly+scrollY-R.sy,Je=R.pinned.filter(ke=>{const ht=ke.getBoundingClientRect();return ht.width>0&&ht.height>0&&ht.right>D.left&&ht.left<D.right&&ht.bottom>D.top&&ht.top<D.bottom}),tt=scrollX===R.sx&&scrollY===R.sy?Je.every(ke=>R.painted.includes(ke)):R.rigid&&!Je.length&&!R.pins.some(ke=>ke.right>Fe-oe&&ke.left<Fe+U+oe&&ke.bottom>Ee-Le&&ke.top<Ee+$+St),re=!d&&tt&&R.size===`${ce.width}:${ce.height}`&&Math.abs(Fe)<.05&&Math.abs(Ee)<.05,ae=m.getTransform(),Ke=Be!==R.key,Oe=!d&&R.ex+R.ey>0&&tt&&ae.a===R.a&&ae.d===R.d&&Fe-oe>R.box.left-.05&&Ee-Le>R.box.top-.05&&Fe+U+oe<R.box.right+.05&&Ee+$+St<R.box.bottom+.05,Tt=R.scrolled;R.scrolled=!1,R.near!==_e.near&&(R.near=_e.near,R.stale=!0);const yt=X-R.at>(d?12:120),Pt=re&&Tt,Wt=!!R.ctx&&(R.stale||(Oe?O:Ke&&!re||yt&&!Pt));if(clearTimeout(R.timer),R.timer=0,R.ctx&&Wt){R.stale=!1,R.key=Be,R.at=X,R.size=`${ce.width}:${ce.height}`,R.lx=se,R.ly=Me,R.sx=scrollX,R.sy=scrollY;const ke=d?0:k,ht=d?0:W,To=Math.round(ke*ae.a),Qt=Math.round(ht*ae.d);R.ex=To,R.ey=Qt,R.a=ae.a,R.d=ae.d,R.e=ae.e,R.f=ae.f,R.box={left:-oe-ke,top:-Le-ht,right:U+oe+ke,bottom:$+St+ht};const Xo={left:D.left-ke,top:D.top-ht,right:D.right+ke,bottom:D.bottom+ht};(R.canvas.width!==ce.width+2*To||R.canvas.height!==ce.height+2*Qt)&&(R.canvas.width=ce.width+2*To,R.canvas.height=ce.height+2*Qt);const ho=R.ctx;ho.setTransform(1,0,0,1,0,0),ho.clearRect(0,0,R.canvas.width,R.canvas.height),ho.setTransform(ae.a,ae.b,ae.c,ae.d,ae.e+To,ae.f+Qt);const fo={pinned:[],touched:!1,loose:!1};hn(ho,ge,{origin:{left:se,top:Me},region:Xo,pinnedIn:D,skip:be=>{var ue;return be===F||be.hasAttribute("data-glass-skip")||!!((ue=_e.near)!=null&&ue.includes(be))||!!v&&be.matches(v)},onStale:()=>{R.stale=!0,_e.dirty=!0,Q.wake()},found:fo}),R.pinned=fo.pinned,R.rigid=!fo.loose,R.painted=[],R.pins=[];for(const be of fo.touched?fo.pinned:[]){const ue=be.getBoundingClientRect();ue.width>0&&ue.height>0&&ue.right>D.left&&ue.left<D.right&&ue.bottom>D.top&&ue.top<D.bottom&&(R.painted.push(be),R.pins.push({left:ue.left-se,top:ue.top-Me,right:ue.right-se,bottom:ue.bottom-Me}))}}m.save(),m.setTransform(1,0,0,1,0,0);const Rt=Oe&&!Wt,$o=Rt?-Math.round(R.ex+R.a*Fe+R.e-ae.e):-R.ex,ee=Rt?-Math.round(R.ey+R.d*Ee+R.f-ae.f):-R.ey;m.drawImage(R.canvas,$o,ee),m.restore(),(Rt?!re||!Tt&&X-R.at>ia.after:Pt&&yt&&!Wt)&&Jn(ke=>R.timer=ke,()=>{R.stale=!0,_e.repaint=!0,Q.wake()});const Se=`${ce.width}:${ce.height}:${$o}:${ee}`,So=Se!==R.read;return R.read=Se,Rt&&So&&(pn=X),Wt||O||So},refract:rt(44,37,Kt)*Math.max(0,(r==null?void 0:r.refraction)??1),magnify:Math.max(0,(r==null?void 0:r.magnify)??0),dispersion:Math.max(0,(r==null?void 0:r.dispersion)??.12),blurCenter:Math.max(0,(r==null?void 0:r.clearBlur)??.35),blurEdge:Math.max(0,(r==null?void 0:r.clearBlurEdge)??2.2),frost:q(z?((M=r==null?void 0:r.dark)==null?void 0:M.tint)??i:i),blur:c,blurMix:r==null?void 0:r.frostMix,radial:(r==null?void 0:r.bendMode)==="radial"?.065*Math.max(0,(r==null?void 0:r.refraction)??1):void 0,bezel:Xt}:void 0,screenX:Jt.left+Jt.width/2,screenY:Jt.top+Jt.height/2,scale:Jt.width/Math.max(U*Pe,.001)}},drawn:()=>{At||(At=!0,F.dataset.glassReady="")},lost:()=>{delete F.dataset.glassReady,_e.grow=1}},bt=()=>F.matches(":disabled, [aria-disabled='true']"),Ze=()=>{_e.dirty=!0,Q.wake()};fe.current=Ze,pe.current=()=>{!p||F.matches(":disabled")||(Ie&&we.current==="merged"&&S.x>=nn?Re=!0:De(),Ze())},ve.current=()=>{!p||F.matches(":disabled")||(K&&(Ye.v+=sa.x,it.v+=sa.y),Nt=Math.max(0,V.current??an),Q.light(_e),Ze())},va.set(F,()=>{Q.light(_e),Ze()});const ro=()=>va.delete(F),Zo=()=>{!p||bt()||($e=!0,Q.wake())},io=()=>{$e=!1,Q.wake()},wt=le=>{!p||le.pointerType!=="mouse"||bt()||(K=!0,Ze())},_o=()=>{$e=!1,K=!1,Ze()},lt=(C?F.closest(C):null)??F;lt!==F&&(_e.pressArea=lt),lt.addEventListener("pointerdown",Zo),lt.addEventListener("pointerup",io),lt.addEventListener("pointercancel",io),lt.addEventListener("pointerenter",wt),lt.addEventListener("pointerleave",_o);const Po=new IntersectionObserver(([le])=>{_e.visible=le.isIntersecting,Ze()});Po.observe(F);const ea=new ResizeObserver(Ze);ea.observe(F),F.addEventListener("glass-measure",Ze);const Oo=new MutationObserver(Ze);Oo.observe(F,{childList:!0,attributes:!0,attributeFilter:["class","disabled","aria-pressed","aria-checked","aria-selected","aria-expanded","data-state"]});const Io=le=>{const ct=le.target instanceof Element?le.target:null;if(!ct)R.scrolled=!0;else if(ct.contains(F))R.stale=!0;else{const Ve=ct.getBoundingClientRect(),ze=j.getBoundingClientRect();if(!(Ve.right>ze.left&&Ve.left<ze.right&&Ve.bottom>ze.top&&Ve.top<ze.bottom))return}_e.repaint=!0,Q.wake()};return Qe&&addEventListener("scroll",Io,{passive:!0,capture:!0}),Q.add(_e),()=>{Q.remove(_e),clearTimeout(R.timer),J.clearRect(0,0,j.width,j.height),Po.disconnect(),ea.disconnect(),F.removeEventListener("glass-measure",Ze),Oo.disconnect(),removeEventListener("scroll",Io,{capture:!0}),lt.removeEventListener("pointerdown",Zo),lt.removeEventListener("pointerup",io),lt.removeEventListener("pointercancel",io),lt.removeEventListener("pointerenter",wt),lt.removeEventListener("pointerleave",_o),delete F.dataset.glassReady,delete F.dataset.glassTone,F.style.removeProperty("--glass-bend");for(const le of Ae)for(const ct of["--glass-drop-x","--glass-drop-size","--glass-drop-out"])le.el.style.removeProperty(ct);j.style.scale="",fe.current=null,ve.current=null,pe.current=null,ro()}},[o,l,d,k,W,Te,v,C,T,p,N]),Xe.jsxs(Xe.Fragment,{children:[Xe.jsx(Zn,{}),Xe.jsx("canvas",{ref:he,"aria-hidden":!0,style:{position:"absolute",zIndex:-1,maxWidth:"none",pointerEvents:"none",width:0,height:0}})]})}export{ns as G,fa as H,Ot as L,It as S,zn as T,He as a,Qn as b,q as c,hn as d,Zn as e,_n as f,fn as g,Bt as h,Un as i,Xe as j,zt as k,rt as l,Co as m,ga as n,os as o,as as p,es as q,wn as r,Xn as s,ts as u};
