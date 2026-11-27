/* Published visual style: never interpolates untrusted HTML or fetches third-party assets. */
(()=>{
 function renderBranch(b){if(!b||!b.ready)return;const t=b.theme||{},root=document.documentElement;
  const set=(k,v)=>{if(/^#[0-9a-f]{6}$/i.test(v||''))root.style.setProperty(k,v)};
  set('--nw-primary',t.primary);set('--nw-accent',t.accent);set('--nw-bg',t.background);
  set('--bg',t.background);set('--green',t.primary);set('--rose',t.accent);
  root.style.setProperty('--nw-font',t.font==='modern'?'"Hiragino Kaku Gothic ProN",sans-serif':t.font==='sans'?'"Yu Gothic",sans-serif':'"Yu Mincho",serif');
  document.body.classList.add('nw-ready');
  const update=(sel,value)=>{document.querySelectorAll(sel).forEach(el=>el.textContent=value)};
  update('.brandname',t.siteName||'We蓮説');update('.seal',t.symbol||'🌸');
  update('.brandsub',`${b.branchName}｜${b.term}`);update('#footerBranch',b.branchName);update('#footerSite',t.siteName||'We蓮説');update('.pond-watermark',`THE LOTUS POND ・ ${b.branchName}`);update('.vision-edition',`${b.branchName} — ${b.term}`);update('.vision-heading span:first-child',b.branchName);
  update('.vision-heading span:last-child',b.term);
  const mainTitle=document.querySelector('.vision-footer h1');if(mainTitle?.firstChild)mainTitle.firstChild.textContent=(t.siteName||'We蓮説')+' ';update('.intro-caption strong',t.siteName||'We蓮説');update('.intro-caption>span',b.branchName);
  update('#overall .section-head h2',`${b.branchName}の成長`);
  const hero=document.getElementById('nwHeroArt');if(hero){hero.querySelector('.nw-hero-symbol').textContent=t.symbol||'🌸';
   if(t.backgroundAssetId){hero.style.backgroundImage=`linear-gradient(90deg,${t.primary||'#34584f'}77,transparent),url('/api/assets/${t.backgroundAssetId}')`;
    const setPosition=()=>{hero.style.backgroundPosition=window.matchMedia('(max-width:750px)').matches?`${t.mobilePosition||50}% center`:`${t.desktopPosition||50}% center`};setPosition();window.addEventListener('resize',setPosition);}
  }
  document.title=`${t.siteName||'We蓮説'}｜${b.branchName}`;
 }
 window.applyNationwideTheme=renderBranch;
})();
