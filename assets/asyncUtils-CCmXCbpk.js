function u(t,r=15e3,i="انتهت مهلة الاتصال بالخادم"){let e;const o=new Promise((n,m)=>{e=setTimeout(()=>m(new Error(i)),r)});return Promise.race([t,o]).finally(()=>clearTimeout(e))}export{u as w};
