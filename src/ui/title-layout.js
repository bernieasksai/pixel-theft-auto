// Title layout is independent of the in-game pixel grid. Use a little extra
// space below the car on tall phones for the touchscreen menu.
function titleFormat(){
  const port=W/H<1.055;
  const cw=port?Math.min(W*.97,H*.715):Math.min(W*.57,H*1.23);
  const cx=port?W*.5:W*.695,base=H*(port?.564:.888);
  const lw=port?Math.min(W*.896,H*.566):Math.min(W*.479,H*.956);
  const logoX=port?(W-lw)/2:W*.267-lw*.5,logoY=port?Math.min(H*.105,Math.max(H*.042,H*.266-lw*.387)):Math.min(H*.259-lw*.187,H*.41-lw*.381);
  return {port,cw,cx,base,logoX,logoY,lw,sky:base-cw*.25};
}
