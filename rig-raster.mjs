// Software fallback for intersecting curved shells. Rasterize only the rig's
// screen rectangle and interpolate reciprocal depth in screen space. This avoids
// painter-sort artifacts on the spokes, jacket, visor, glass and cabin.
export function drawRig(ctx,faces,w,h,cache){
 if(!faces.length)return;
 let l=w,t=h,r=0,b=0;
 for(const f of faces)for(const [x,y] of f.pts){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y)}
 l=Math.max(0,Math.floor(l)-1);t=Math.max(0,Math.floor(t)-1);
 const W=Math.min(w,Math.ceil(r)+1)-l,H=Math.min(h,Math.ceil(b)+1)-t;
 if(W<=0||H<=0)return;
 const canvas=cache.tile??=document.createElement('canvas');
 if(canvas.width<W||canvas.height<H){canvas.width=Math.ceil(W/64)*64;canvas.height=Math.ceil(H/64)*64}
 const tile=canvas.getContext('2d'),img=tile.createImageData(W,H),rgba=img.data;
 if(!cache.depth||cache.depth.length<W*H)cache.depth=new Float32Array(W*H);
 const depth=cache.depth;depth.fill(0,0,W*H);
 function tri(a,b,c,rgb,alpha){
  const ax=a[0]-l-.5,ay=a[1]-t-.5,bx=b[0]-l-.5,by=b[1]-t-.5,cx=c[0]-l-.5,cy=c[1]-t-.5;
  const det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(det)<1e-6)return;
  const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),x1=Math.min(W-1,Math.floor(Math.max(ax,bx,cx)));
  const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy))),y1=Math.min(H-1,Math.floor(Math.max(ay,by,cy)));
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const u=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/det,v=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/det;
   if(u<-.00001||v<-.00001||u+v>1.00001)continue;
   const z=-u/a[2]-v/b[2]-(1-u-v)/c[2],i=y*W+x,j=i*4;
   if(z<=depth[i])continue;
   depth[i]=z;
   if(alpha===1||!rgba[j+3]){
    rgba[j]=rgb[0];rgba[j+1]=rgb[1];rgba[j+2]=rgb[2];rgba[j+3]=255*alpha
   }else for(let k=0;k<3;k++)rgba[j+k]+=alpha*(rgb[k]-rgba[j+k])
  }
 }
 for(const clear of [false,true])for(const f of faces)if((f.alpha<1)===clear){
  for(let i=1;i<f.pts.length-1;i++)tri(f.pts[0],f.pts[i],f.pts[i+1],f.rgb,f.alpha)
 }
 tile.putImageData(img,0,0);ctx.drawImage(canvas,0,0,W,H,l,t,W,H)
}
