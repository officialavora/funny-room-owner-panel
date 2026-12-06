(function(root){'use strict';
const levels=[10,25,50,100,250,500];
const species=[{name:'Clownfish',value:3,hp:1,color:'#ff9d38',size:17},{name:'Butterfly',value:5,hp:2,color:'#f4d64a',size:20},{name:'Rosefin',value:8,hp:3,color:'#e764d7',size:24},{name:'Blue ray',value:15,hp:5,color:'#5dc4fc',size:32},{name:'Golden turtle',value:30,hp:9,color:'#eab94c',size:35},{name:'Reef dragon',value:80,hp:22,color:'#7de4a5',size:56},{name:'Mermaid',value:100,hp:28,color:'#d7a2ff',size:43}];
function create(){return{coins:20000,level:3,caught:0,earned:0,spent:0,history:[]}}
function fire(s){let cost=levels[s.level];if(s.coins<cost)return false;s.coins-=cost;s.spent+=cost;return cost}
function hit(f,power){f.damage=(f.damage||0)+power/100;return f.damage>=species[f.type].hp}
function reward(s,f,now){if(f.caught)return 0;f.caught=true;let value=species[f.type].value*(f.lastPower||100);s.coins+=value;s.earned+=value;s.caught++;s.history.unshift({time:now,name:species[f.type].name,stake:f.lastPower||100,win:value});s.history.length=Math.min(100,s.history.length);return value}
const api={levels,species,create,fire,hit,reward};if(typeof module!=='undefined')module.exports=api;else root.FishEngine=api;
})(typeof window==='undefined'?globalThis:window);
