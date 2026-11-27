import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Group, InstancedMesh, Object3D, Color, MathUtils, Mesh, MeshBasicMaterial, PointLight, CanvasTexture } from 'three';

export default function Destruction({clock, color, tint, origin, heavy=false}:{clock:{current:number};color:string;tint:string;origin:[number,number,number];heavy?:boolean}) {
 const group=useRef<Group>(null), chunks=useRef<InstancedMesh>(null), sparks=useRef<InstancedMesh>(null), dust=useRef<InstancedMesh>(null), light=useRef<PointLight>(null), ring=useRef<Mesh>(null);
 const dummy=useMemo(()=>new Object3D(),[]);
 const pieces=useMemo(()=>Array.from({length:100},(_,i)=>{const a=i*2.399963;return {a, speed:(.5+(i%11)*.19)*(heavy?1.25:1), up:.8+(i%8)*.27, y:.15+(i%13)*.075, size:i<18?.13+(i%4)*.022:.025+(i%7)*.012, spin:2+(i%7)*.8};}),[heavy]);
 const texture=useMemo(()=>{const c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d')!;const g=ctx.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,0.8)');g.addColorStop(.4,'rgba(255,255,255,0.32)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.fillRect(0,0,64,64);return new CanvasTexture(c);},[]);
 useFrame(({camera})=>{
  const t=clock.current-2.32;if(!group.current)return;group.current.visible=t>=0&&t<2.5;if(!group.current.visible)return;
  const d=Math.max(0,t), fade=1-MathUtils.smoothstep(d,1.5,2.45);
  if(chunks.current){pieces.forEach((p,i)=>{const hit=(p.up+Math.sqrt(p.up*p.up+19.6*p.y))/9.8;const after=Math.max(0,d-hit);const travel=Math.min(d,hit)+Math.min(after,.55)*.25;const bounce=Math.max(0,p.up*.28*after-4.9*after*after);const y=d<hit?p.y+p.up*d-4.9*d*d:p.size*.5+bounce;dummy.position.set(Math.cos(p.a)*(.13+p.speed*travel),Math.max(p.size*.5,y),Math.sin(p.a)*(.13+p.speed*travel));dummy.rotation.set(p.a+d*p.spin,p.a*.7+d*p.spin*.6,d*p.spin*.8);dummy.scale.set(p.size*fade,p.size*(.65+i%3*.25)*fade,p.size*fade);dummy.updateMatrix();chunks.current!.setMatrixAt(i,dummy.matrix);chunks.current!.setColorAt(i,new Color(color==='w'?(i%5===0?'#ad8950':'#c9c0ad'):(i%5===0?'#9982ba':'#55566a')).multiplyScalar(.72+(i%7)*.09));});chunks.current.instanceMatrix.needsUpdate=true;if(chunks.current.instanceColor)chunks.current.instanceColor.needsUpdate=true;}
  if(sparks.current){for(let i=0;i<40;i++){const a=i*2.399963,s=1.7+(i%6)*.4;dummy.position.set(Math.cos(a)*s*d,.7+(1+i%4*.5)*d-3*d*d,Math.sin(a)*s*d);dummy.rotation.set(a,d*7,a);dummy.scale.setScalar(Math.max(0,1-d/.6)*.035);dummy.updateMatrix();sparks.current.setMatrixAt(i,dummy.matrix);}sparks.current.instanceMatrix.needsUpdate=true;}
  if(dust.current){for(let i=0;i<24;i++){const a=i*2.399963;dummy.position.set(Math.cos(a)*(.2+d*(.3+i%5*.12)),.12+d*(.14+i%4*.09),Math.sin(a)*(.2+d*(.3+i%5*.12)));dummy.quaternion.copy(camera.quaternion);dummy.scale.setScalar(.3+d*.65);dummy.updateMatrix();dust.current.setMatrixAt(i,dummy.matrix);}dust.current.instanceMatrix.needsUpdate=true;(dust.current.material as MeshBasicMaterial).opacity=.28*(1-MathUtils.smoothstep(d,.2,2.3));}
  if(light.current)light.current.intensity=18*Math.max(0,1-d/.35);
  if(ring.current){ring.current.scale.setScalar(.2+d*2.7);(ring.current.material as MeshBasicMaterial).opacity=.65*Math.max(0,1-d/1.05);}
 });
 return <group ref={group} position={origin} visible={false}>
 <instancedMesh ref={chunks} args={[undefined,undefined,100]} frustumCulled={false} castShadow><icosahedronGeometry args={[1,0]}/><meshStandardMaterial roughness={.94}/></instancedMesh>
 <instancedMesh ref={sparks} args={[undefined,undefined,40]} frustumCulled={false}><octahedronGeometry args={[1,0]}/><meshBasicMaterial color={tint} toneMapped={false}/></instancedMesh>
 <instancedMesh ref={dust} args={[undefined,undefined,24]} frustumCulled={false} renderOrder={5}><planeGeometry args={[1,1]}/><meshBasicMaterial map={texture} color={color==='w'?'#c9b89c':'#8c819e'} transparent depthWrite={false} opacity={0}/></instancedMesh>
 <pointLight ref={light} position={[0,.8,0]} color={tint} intensity={0} distance={4}/>
 <mesh ref={ring} position={[0,.025,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[.88,1,64]}/><meshBasicMaterial color={tint} transparent depthWrite={false} opacity={0}/></mesh>
 </group>;
}
