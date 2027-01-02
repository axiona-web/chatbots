/* Prepínač svetlý / tmavý motív. Počiatočný motív nastaví inline skript v <head> (bez bliknutia). */
(function(){
  var root=document.documentElement;
  var L={sk:['Tmavý režim','Svetlý režim'],en:['Dark mode','Light mode'],de:['Dunkler Modus','Heller Modus']}[(root.lang||'sk').slice(0,2)]||['Tmavý režim','Svetlý režim'];
  function label(b){var l=root.dataset.theme==='light';b.title=b.ariaLabel=l?L[0]:L[1];}
  document.querySelectorAll('.theme-toggle').forEach(function(b){
    label(b);
    b.addEventListener('click',function(){
      root.dataset.theme=root.dataset.theme==='light'?'dark':'light';
      try{localStorage.setItem('axiona-theme',root.dataset.theme);}catch(e){}
      document.querySelectorAll('.theme-toggle').forEach(label);
    });
  });
  /* Hlavička nad obrázkom: pri posunutí dostane podklad; logo má na tmavom podklade svetlú verziu. */
  var body=document.body;
  if(body.classList.contains('sc')){
    var lg=document.querySelector('nav .ax-logo'),hl=function(){
      var p=window.scrollY>24;body.classList.toggle('pas',p);
      if(lg)lg.classList.toggle('ax-logo--dark',!p||root.dataset.theme==='dark');
    };
    addEventListener('scroll',hl,{passive:true});new MutationObserver(hl).observe(root,{attributes:true,attributeFilter:['data-theme']});hl();
  }
})();
