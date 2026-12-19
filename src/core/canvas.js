if(window.__PTA_SHELL)throw new Error('PTA mp2 debug shell: the game runs in the two frames');
'use strict';
// ======================================================================
//  PIXEL THEFT AUTO  -  single-file GTA2-style top-down action game
// ======================================================================
const TAU=Math.PI*2, PI=Math.PI;
const cv=document.getElementById('c'), ctx=cv.getContext('2d');
const buf=document.createElement('canvas'), front=buf.getContext('2d');
let g=front;
let W=0,H=0,PIX=2,LW=320,LH=180,U=1,HIRES=true;try{HIRES=localStorage.getItem('pta_lores')!=='1';}catch(e){}
