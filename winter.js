/* Календарь зимней квартиры, открытки и занятия. Рисование не выдаёт подарки:
   альбом и dev.html могут ставить одну и ту же сцену сколько угодно раз. */
window.WINTER=(()=>{
  'use strict';
  const S=SCENES_API;
  const colors={
    berry:['Рябина','#dc384c'],honey:['Мёд','#e8a12c'],ice:['Лёд','#63b9eb'],
    plum:['Слива','#9e57b0'],mint:['Мята','#4abf9b']
  };
  const gifts=['lastOrange','vetaPlaid','pengFlower','bigQuiet'];
  const special=d=>d.getFullYear()===2026&&d.getMonth()===11&&d.getDate()===19;
  const winterDay=d=>[11,0,1].includes(d.getMonth());
  function count(d){
    if(d.getFullYear()>2026)return 4;
    if(d.getFullYear()<2026||d.getMonth()!==11)return 0;
    return [1,19,25,31].filter(day=>d.getDate()>=day).length;
  }
  function valid(w,studio){
    if(!w||!Array.isArray(w.slots)||w.slots.length!==8||!Array.isArray(w.opened))return false;
    const sewn=new Set((studio?.made||[]).filter(d=>d.kind==='globe').map(STUDIO.key));
    const unique=new Set();
    for(const key of w.slots){
      if(key===null||typeof key==='string'&&Object.hasOwn(colors,key))continue;
      if(!sewn.has(key)||unique.has(key))return false;
      unique.add(key);
    }
    const step=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max;
    return step(w.snowman,4)&&step(w.presents,4)&&new Set(w.opened).size===w.opened.length&&w.opened.every(i=>step(i,w.presents-1));
  }
  function only(W,...ids){
    for(const id of [...STUDIO.toys,'veta'])if(!ids.includes(id))W.pose(id,{visible:false});
  }
  const stories=[
    {id:'bigBrother',title:'Старший брат Шкета',cta:'Перевернуть бирку',
      line:'На бирке написано «плюшевый бобер игрушка». Шкет обошёл брата кругом. «Бобер, а плотину строить будем?»',
      end:'«Сначала снимем с тебя ценник». Бобер лёг у края кровати. Шкет тут же пристроился под бок. На обороте бирки теперь написано «Старший брат».',
      draw(W,end){
        only(W,'shket','bober');
        S.brothers(W,.663,{x:end?-.59:-1.02,z:end?.27:.22,ry:end?-1.24:-.68,eyes:end?'happy':'wide',anim:end?'breathe':'wiggle'},
          {x:.64,z:-.55,ry:-2.28});
        if(end){W.P.hearts([[-.47,1.53,.21]]);W.P.sign(.92,.59,['Старший','брат']);}
        else W.P.tag(.89,.73);
      }},
    {id:'velcro',title:'Самостоятельный Шкет',cta:'Позвать Бобра',
      line:'Шкет решил, что уже большой и будет ходить один. Бобер встал за водой.',
      end:'До кухни они дошли вдвоём. «Я сам иду, — объяснил Шкет со спины Бобра. — Просто на тебе».',
      draw(W,end){
        only(W,'bober','shket');
        S.brothers(W,.79,end?{x:-.29,z:-.18,y:W.TOP+1.37,ry:-.57,eyes:'happy'}:{x:-1.02,z:.42,ry:-.23,anim:'wiggle'},
          {x:end?-.27:.43,z:-.18,ry:end?-.58:-2.48});
        W.P.cup(1.32,.22,'#8dc1cb');
      }},
    {id:'lastOrange',title:'Последняя долька',cta:'Разделить со Шкетом',
      line:'Шкет пересчитал дольки. Потом ещё раз. Самую большую положил на твою подушку и сел рядом. Смотрит в другую сторону. Очень старается.',
      end:'«Это я тебе оставил!» Вета поделилась. Бобер тихонько подвинул к ним вторую мандаринку. Знал, что одной не хватит.',
      draw(W,end){
        only(W,'bober','shket','veta');
        W.pose('veta',{x:-.91,z:-.42,eyes:'happy',s:.85});
        S.brothers(W,.57,{x:-.1,z:.48,ry:end?-2.8:-.49,eyes:end?'happy':'open'},{x:1.04,z:-.55,ry:-2.22});
        W.P.pillow(-1.03,W.TOP+.12,.6,.48,.12,.32,'#f3ccd2');
        W.P.tangerine(-1.02,W.TOP+.33,.6,.12);
        if(end){W.P.tangerine(.46,W.TOP+.13,.53,.14);W.P.hearts([[-.36,1.57,.14]]);}
      }},
    {id:'vetaPlaid',title:'Мерка для Веты',cta:'Примерить плед',
      line:'Маня сшила тебе плед. Длину измеряла в Шкетах. Первый Шкет всё время убегал, поэтому Бобер держал начало сантиметра.',
      end:'Уместилась Вета. Уместилась Маня. Из-под края высунулся нос. «А вы с запасом на меня шили?»',
      draw(W,end){
        only(W,'manya','shket','veta');
        W.pose('veta',{x:.32,z:-.42,s:.8,eyes:end?'closed':'happy',lie:end?'back':null});
        W.pose('manya',{x:-.99,z:-.18,s:.79,ry:.33,eyes:'happy',arms:['out','out']});
        W.pose('shket',{x:1.09,z:end?.12:.16,ry:-1.77,s:.61,eyes:'happy'});
        const blanket=W.P.findItem({kind:'mat',fabric:'rose',print:'heart'},end?.23:.02,end?.26:.27);
        blanket.scale.set(end?1.32:1,.85,1.05);
        blanket.rotation.x=end?.52:.16;
        blanket.position.y=W.TOP+(end?.52:.09);
      }},
    {id:'pengFlower',title:'Встречающий',cta:'Обнять Пингвина',
      line:'Пингвин караулил у двери с цветком. «Просто стою. Просто с цветком. А вот и ты».',
      end:'Вета обняла его прямо в коридоре. Пингвин забыл свою речь. В ней было два слова. «Я соскучился».',
      draw(W,end){
        only(W,'peng','veta');
        W.pose('peng',{x:end?.35:.64,z:.04,ry:-.48,eyes:end?'happy':'open',flips:['out','out'],s:.82});
        W.pose('veta',{x:end?-.37:-.8,z:-.1,ry:.63,arms:['hug','hug'],s:.92,eyes:'happy'});
        W.P.souvenir('flower',end?.84:0,.51);
        if(end)W.P.hearts([[0,1.94,.04]]);
      }},
    {id:'bigQuiet',title:'Тихий час для Веты',cta:'Прижаться покрепче',
      line:'«Сегодня всё на нас». Бобер подставил мягкий бок. Маня укрыла тебя, Пингвин погасил свет. Шкет шёпотом спросил, можно ли ему тоже.',
      end:'Можно. Даже Шкет притих. Бобер лежит с краю, чтобы этой ночью никто не свалился. Особенно Пингвин.',
      draw(W,end){S.sleepSetup(W);if(end){W.pose('peng',{x:.35,z:.94,s:.89,lie:'side',eyes:'closed',anim:'sleep'});W.P.hearts([[-.1,1.63,-.52]]);}}},
    {id:'ourDecember',title:'Наше 19-е · 17 месяцев',cta:'Зажечь звезду',
      line:'На ёлке шестнадцать огоньков. Шкет полез в коробку за семнадцатым. Бобер поставил его повыше. «Вета, теперь ты!»',
      end:'Семнадцать месяцев вместе. Вета, мне очень нравится, что у нас дома даже у плюшевых капибар есть семья. Люблю тебя. ♥ Женя',
      draw(W,end){
        W.sky({tod:end?'night':'evening',snow:true});
        W.P.fir(-.97,-.55,1.38,false,end);
        W.pose('manya',{x:-.57,z:.5,s:.55,eyes:'happy',arms:['wave','down']});
        W.pose('peng',{x:.08,z:.08,s:.935,eyes:'open',flips:['down','down']});
        S.brothers(W,.478,{x:1.06,z:-.49,y:W.TOP+.85,ry:-2.6,eyes:'happy'},{x:1.06,z:-.49,ry:-1.91});
        if(end){W.P.confetti(26);W.P.hearts([[-.87,2.52,-.32],[.14,2.22,.19]]);}
      }}
  ];
  for(const story of stories){
    const event=story.id==='ourDecember';
    const sc={id:story.id,title:story.title,winter:true,cta:story.cta,rarity:event?'special':'common',
      hint:event?'19 декабря 2026 года':'В зимнем доме',when:()=>false,text:()=>story.line,setup:W=>story.draw(W,false)};
    S.SCENES.push(sc);S.byId[sc.id]=sc;
  }
  function remember(state,id){
    const i=gifts.indexOf(id);
    if(i>=0&&i<state.winter.presents&&!state.winter.opened.includes(i))state.winter.opened.push(i);
  }
  function next(state,d){
    const options=['velcro',...gifts.slice(0,count(d))];
    const unseen=options.find(id=>!state.seen[id]);
    return unseen || (Math.random()<(winterDay(d)?.21:.09)?S.pick(options):null);
  }
  function init({state,save,now,studio,content,button,group,stage,caption,begin,page,controls}){
    if(!valid(state.winter,state.studio))state.winter={slots:Array(8).fill(null),snowman:0,presents:0,opened:[]};
    const w=state.winter;
    WORLD.setWinter(w);
    function refresh(){
      const n=count(now());
      if(n>w.presents){w.presents=n;save();}
    }
    refresh();
    function story(id,end=false){
      const s=stories.find(item=>item.id===id);
      if(!s||id==='ourDecember'&&!special(now())&&!state.seen[id])return;
      if(!state.seen[id]){state.seen[id]=Date.now();state.fresh.push(id);}
      remember(state,id);
      if(id==='ourDecember'&&special(now()))state.specialDay='2026-12-19';
      save();
      begin(id==='pengFlower'?'hall':'bedroom',W=>s.draw(W,end));
      caption(s.title,end?s.end:s.line,[['again',end?'Сначала':s.cta],['winter','Зимний дом']]);
      controls(a=>{if(a==='again')story(id,!end);if(a==='winter')menu();});
    }
    function rest(){story('bigQuiet');}
    function menu(){
      refresh();page('Зимний дом');
      const card=document.createElement('div');card.className='winter-intro';
      card.innerHTML='<h3>Пока ты снимала варежки…</h3><p>Бобер распутал гирлянду. Шкет запутался обратно.</p>';content.append(card);
      if(special(now())||state.seen.ourDecember)button(content,'Наше 19-е · 17 месяцев',()=>story('ourDecember'),'pill wide');
      const list=group();list.className='winter-grid';
      button(list,'Нарядить ёлку',()=>tree());button(list,'Я устала',rest);
      button(list,'Снеговик',snow);button(list,'Снежки',play);
      button(list,'Мастерская Мани',()=>studio.workshop());button(list,'Мои работы',studio.collection);
      const h=document.createElement('h3');h.textContent='Под ёлкой';content.append(h);
      const boxes=group();
      gifts.forEach((id,i)=>{
        if(i<w.presents)button(boxes,w.opened.includes(i)?S.byId[id].title:'🎁 '+['От Шкета','От Мани','От Пингвина','От Бобра'][i],()=>{
          story(id);
        });
      });
      if(w.presents<4){
        const hint=document.createElement('p');hint.textContent='Следующий свёрток появится '+[1,19,25,31][w.presents]+' декабря.';content.append(hint);
      }
      const brothers=group();
      button(brothers,'Знакомство с Бобром',()=>story('bigBrother'));
      button(brothers,'Два брата',()=>story('velcro'));
    }
    function tree(chosen='berry'){
      refresh();
      const sewn=state.studio.made.filter(d=>d.kind==='globe').map(STUDIO.item);
      function palette(){
        page('Коробка с игрушками');
        const choices=group();
        for(const [key,[name,color]] of Object.entries(colors)){
          const b=button(choices,'',()=>tree(key));
          const chip=document.createElement('i');chip.className='winter-swatch';chip.style.backgroundColor=color;
          const label=document.createElement('span');label.textContent=name;b.append(chip,label);
        }
        for(const item of sewn)button(choices,item.name+' · '+S.WHO[item.owner].name,()=>tree(item.id));
        button(content,'Сшить шар или шапку',()=>studio.workshop(),'pill wide');
        button(content,'Назад к ёлке',paint,'ghost-btn');
      }
      function paint(){
        begin('bedroom',W=>{
          W.sky({snow:true,tod:'evening'});only(W,'shket','bober');
          W.P.fir(0,-.3,1.56,true);
          S.brothers(W,.401,{x:-1.17,z:.45,ry:-.53,anim:'wiggle'},{x:1.23,z:.2,ry:-1.97});
        });
        const item=sewn.find(f=>f.id===chosen);
        const label=chosen?(item?.name||colors[chosen][0]):'Снимаем игрушки';
        caption('Наша ёлка · '+w.slots.filter(Boolean).length+' из 8',label+'. Коснись шарика на ветке или выбери место кнопкой.',
          [['palette','Выбрать'],['place',chosen?'Повесить':'Снять'],['remove',chosen?'Снимать':'Наряжать'],['back','Готово']]);
        function place(i){
          if(i<0){palette();return;}
          if(item)w.slots=w.slots.map(v=>v===chosen?null:v);
          w.slots[i]=chosen;save();paint();
        }
        function tap(e){const i=WORLD.slotAt(e.clientX,e.clientY);if(i!==null)place(i);}
        stage.addEventListener('pointerup',tap);
        controls(a=>{
          if(a==='palette')palette();
          if(a==='remove'){chosen=chosen?null:'berry';paint();}
          if(a==='back')menu();
          if(a==='place'){
            page('Куда повесим?');const list=group();
            const positions=['Слева внизу','Внизу','Справа внизу','Слева в центре','Справа в центре','Слева вверху','Справа вверху','Под звездой'];
            w.slots.forEach((v,i)=>{if(chosen||v)button(list,positions[i]+(v?' ●':''),()=>place(i));});
            button(content,'К ёлке',paint,'ghost-btn');
          }
        },()=>stage.removeEventListener('pointerup',tap));
      }
      paint();
    }
    function snow(){
      begin('balcony',W=>{
        W.sky({snow:true});W.P.snowPal(w.snowman);
        W.pose('manya',{x:-1.23,z:-.46,s:.72,arms:['wave','down']});
        W.pose('peng',{x:1.03,z:-.41,s:1.065,eyes:'open',flips:['out','down']});
        S.brothers(W,.4,{x:-.94,z:.56,eyes:'wide'},{x:.94,z:.73});
      });
      const lines=['Маня принесла морковку. Шкет уже откусил кончик.','Пингвин укатал снег крыльями. Теперь голову!','Шкет, морковку. Хотя бы то, что осталось.','«Он замёрз», — постановила Маня.','«Наконец-то нормальная погода». Пингвин решил зимовать с новым другом.'];
      caption('На балконе',lines[w.snowman],[['roll',['Скатать ком','Добавить голову','Сделать лицо','Укутать','Слепить ещё'][w.snowman]],['play','Снежки']]);
      controls(a=>{if(a==='roll'){w.snowman=(w.snowman+1)%5;save();snow();}if(a==='play')play();});
    }
    function play(){
      let ball,raf,fly=null,last=0,clock=0,score=0,shots=0,down;
      begin('balcony',W=>{
        W.sky({snow:true});only(W,'peng','shket','bober');
        W.pose('peng',{x:0,z:-.39,s:1.02,flips:['out','out']});
        S.brothers(W,.39,{x:-1.28,z:.4,ry:-.59,eyes:'happy'},{x:1.31,z:.49,ry:-2.06});
        ball=W.P.snowball();
      });
      const start=ball.position.clone();
      function update(line){
        caption('Снежки · '+score+' из '+shots,line,shots<5?[['left','Влево'],['mid','Прямо'],['right','Вправо']]:[['again','Ещё раз'],['snow','Снеговик']]);
      }
      update('Пингвин ловит снежки. Брось ему пять штук свайпом вверх или кнопками.');
      function toss(x){if(!fly&&shots<5)fly={time:0,x};}
      function tick(time){
        const dt=last?Math.min(.075,(time-last)/1000):0;last=time;clock+=dt;
        const x=.81*Math.sin(clock*1.72);WORLD.moveHeroX('peng',x);
        if(fly){
          const u=Math.min(1,fly.time+=dt*1.95);
          ball.position.set(u*fly.x,start.y+.56*u+1.85*u*(1-u),start.z-1.42*u);
          if(u===1){
            const got=Math.abs(x-fly.x)<.45;
            shots++;if(got)score++;
            WORLD.react(got?'peng':'shket',got?'squish':'hop');
            update(shots===5?'Бобер записал результат. Шкет уже лепит следующую партию.':got?'Поймал! «Ещё один, Вета!»':'Мимо! Шкет побежал искать снежок в снегу.');
            fly=null;ball.position.copy(start);ball.visible=shots<5;
          }
        }
        if(shots<5)raf=requestAnimationFrame(tick);
      }
      function aim(e){down=e;stage.setPointerCapture(e.pointerId);}
      function release(e){
        if(!down||down.pointerId!==e.pointerId)return;
        if(down.clientY-e.clientY>14)toss(Math.max(-1,Math.min(1,4*(e.clientX-down.clientX)/stage.clientWidth)));
        down=null;
      }
      stage.addEventListener('pointerdown',aim);stage.addEventListener('pointerup',release);
      raf=requestAnimationFrame(tick);
      controls(a=>{
        if(a==='again')play();else if(a==='snow')snow();else if(['left','mid','right'].includes(a))toss({left:-.72,mid:0,right:.72}[a]);
      },()=>{cancelAnimationFrame(raf);stage.removeEventListener('pointerdown',aim);stage.removeEventListener('pointerup',release);});
    }
    return {menu,tree,snow,story,rest,refresh};
  }
  return {init,valid,next,special,remember};
})();
