import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';

type Vec = [number, number, number];
type Props = { type: string; color: string; moving?: boolean; facing?: number; attack?: { current: number } };
function Block({ p, s, c, r = [0,0,0] }: {p:Vec;s:Vec;c:string;r?:Vec}) {
  return <mesh position={p} rotation={r} castShadow receiveShadow><boxGeometry args={s}/><meshStandardMaterial color={c} roughness={0.87} metalness={0.08}/></mesh>;
}
function Stone({p,s,c}: {p:Vec;s:Vec;c:string}) {
  return <mesh position={p} scale={s} castShadow><icosahedronGeometry args={[1,1]}/><meshStandardMaterial color={c} roughness={0.82}/></mesh>;
}
function Rod({p,r=[0,0,0],top,bottom,h,c}: {p:Vec;r?:Vec;top:number;bottom:number;h:number;c:string}) {
  return <mesh position={p} rotation={r} castShadow><cylinderGeometry args={[top,bottom,h,8]}/><meshStandardMaterial color={c} roughness={0.66} metalness={0.2}/></mesh>;
}
function Sword({metal,trim,large=false}:{metal:string;trim:string;large?:boolean}) {
  const length=large?0.55:0.38;
  return <group position={[0,-0.27,0.07]} rotation={[0,0,-0.2]}>
    <Rod p={[0,0,0]} top={0.024} bottom={0.024} h={0.15} c={trim}/>
    <Block p={[0,0.09,0]} s={[0.19,0.045,0.055]} c={trim}/>
    <Block p={[0,0.12+length/2,0]} s={[0.09,length,0.035]} c={metal}/>
    <mesh position={[0,0.15+length,0]}><coneGeometry args={[0.064,0.12,4]}/><meshStandardMaterial color={metal} metalness={0.4} roughness={0.45}/></mesh>
  </group>;
}
function Shield({stone,trim,large=false}:{stone:string;trim:string;large?:boolean}) {
  return <group position={[0,-0.19,0.13]} scale={large?1.2:0.9}>
    <Block p={[0,0,0]} s={[0.29,0.39,0.07]} c={trim}/>
    <Block p={[0,0,0.045]} s={[0.24,0.33,0.045]} c={stone}/>
    <Block p={[0,0,0.08]} s={[0.045,0.29,0.025]} c={trim}/>
    <Block p={[0,0.055,0.08]} s={[0.17,0.045,0.025]} c={trim}/>
  </group>;
}
function Staff({trim,glow}:{trim:string;glow:string}) {
 return <group position={[0,-0.08,0.1]}><Rod p={[0,0.05,0]} top={0.024} bottom={0.035} h={0.87} c={trim}/><mesh position={[0,0.53,0]}><octahedronGeometry args={[0.105]}/><meshStandardMaterial color={glow} emissive={glow} emissiveIntensity={1.6}/></mesh></group>;
}
export default function ChessWarrior({type,color,moving=false,facing,attack}:Props) {
  const white=color==='w';
  const stone=white?'#c9c2ad':'#43475a';
  const armor=white?'#ddd4bf':'#656779';
  const trim=white?'#ac8950':'#9a7fca';
  const glow=white?'#81ddff':'#c49aff';
  const mage=type==='b'||type==='q';
  const mounted=type==='n';
  const heavy=type==='r';
  const royal=type==='k'||type==='q';
  const body=useRef<Group>(null);
  const left=useRef<Group>(null),right=useRef<Group>(null);
  const legL=useRef<Group>(null),legR=useRef<Group>(null);
  const horseFL=useRef<Group>(null),horseFR=useRef<Group>(null),horseBL=useRef<Group>(null),horseBR=useRef<Group>(null);
  useFrame(({clock})=>{
    const t=clock.elapsedTime; const stride=moving?Math.sin(t*12):0;
    if(body.current) body.current.position.y=(mounted?0.64:0.09)+ (moving?Math.abs(stride)*0.055:Math.sin(t*2.1)*0.012);
    if(left.current) left.current.rotation.x=moving?stride*0.45:Math.sin(t*1.7)*0.035;
    if(right.current) right.current.rotation.x=moving?-stride*0.45:Math.sin(t*1.7+1)*0.035;
    const a=attack?.current ?? 0;
    if(a>0){
      const wind=Math.sin(Math.min(a/0.45,1)*Math.PI/2);
      const hit=Math.max(0,Math.min(1,(a-0.45)/0.25));
      const recovery=Math.max(0,Math.min(1,(a-0.70)/0.30));
      const swing=(wind*(1-hit)*1.9-hit*1.2)*(1-recovery);
      if(right.current){right.current.rotation.x=heavy?-swing*1.3:mage?-swing*0.65:-swing;right.current.rotation.z=mage?0.2:0.5*wind*(1-recovery);}
      if(body.current){body.current.rotation.y=(mage?0.12:0.48)*Math.sin(a*Math.PI);body.current.rotation.x=0.14*Math.sin(a*Math.PI);}
    } else {if(right.current)right.current.rotation.z=0;if(body.current){body.current.rotation.x=0;body.current.rotation.y=0;}}
    if(legL.current) legL.current.rotation.x=stride*0.48;
    if(legR.current) legR.current.rotation.x=-stride*0.48;
    for(const [i,ref] of [horseFL,horseFR,horseBL,horseBR].entries()) if(ref.current) ref.current.rotation.x=stride*(i===0||i===3?0.55:-0.55);
  });
  const scale=type==='p'?0.78:mounted?0.78:heavy?1.02:royal?1.02:0.93;
  return <group rotation={[0,facing ?? (white?Math.PI:0),0]} scale={scale}>
    <Rod p={[0,0.045,0]} top={0.37} bottom={0.42} h={0.09} c={trim}/>
    {mounted&&<group>
      <Stone p={[0,0.49,0]} s={[0.22,0.24,0.42]} c={stone}/>
      <Block p={[0,0.69,0]} s={[0.32,0.075,0.31]} c={trim}/>
      <Block p={[0,0.66,0.29]} s={[0.18,0.37,0.2]} r={[0.3,0,0]} c={armor}/>
      <Stone p={[0,0.88,0.4]} s={[0.15,0.16,0.23]} c={stone}/>
      <Block p={[0,0.84,0.54]} s={[0.2,0.14,0.2]} c={armor}/>
      {[-1,1].map(x=><group key={x}><Block p={[x*0.08,1.03,0.36]} s={[0.055,0.16,0.07]} c={stone}/><mesh position={[x*0.135,0.91,0.44]}><sphereGeometry args={[0.025,8,8]}/><meshStandardMaterial color={glow} emissive={glow} emissiveIntensity={1}/></mesh></group>)}
      {[horseFL,horseFR,horseBL,horseBR].map((ref,i)=><group key={i} ref={ref} position={[i%2===0?-0.14:0.14,0.42,i<2?0.26:-0.26]}><Block p={[0,-0.14,0]} s={[0.1,0.28,0.12]} c={stone}/><Block p={[0,-0.31,0.025]} s={[0.13,0.1,0.16]} c={armor}/></group>)}
      <Block p={[0,0.36,-0.43]} s={[0.08,0.29,0.08]} r={[-0.45,0,0]} c={stone}/>
    </group>}
    <group ref={body} position={[0,mounted?0.64:0.09,0]} scale={mounted?0.74:1}>
      {mage?<mesh position={[0,0.29,0]} castShadow><coneGeometry args={[0.28,0.58,8]}/><meshStandardMaterial color={stone} roughness={0.88}/></mesh>:<>
        <group ref={legL} position={[-0.11,0.39,0]} rotation={[mounted?-0.5:0,0,0]}><Block p={[0,-0.12,0]} s={[0.14,0.25,0.16]} c={stone}/><Block p={[0,-0.26,0.035]} s={[0.16,0.11,0.23]} c={armor}/></group>
        <group ref={legR} position={[0.11,0.39,0]} rotation={[mounted?-0.5:0,0,0]}><Block p={[0,-0.12,0]} s={[0.14,0.25,0.16]} c={stone}/><Block p={[0,-0.26,0.035]} s={[0.16,0.11,0.23]} c={armor}/></group>
      </>}
      <Block p={[0,0.59,0]} s={[heavy?0.43:0.33,0.39,0.24]} c={armor}/>
      <Stone p={[0,0.64,0.105]} s={[heavy?0.23:0.17,0.18,0.09]} c={stone}/>
      <Block p={[0,0.43,0]} s={[0.36,0.065,0.27]} c={trim}/>
      <Block p={[0,0.43,0.15]} s={[0.1,0.08,0.04]} c={armor}/>
      {(royal||mage)&&<Block p={[0,0.49,-0.16]} s={[0.39,0.63,0.07]} r={[-0.13,0,0]} c={stone}/>}
      <group ref={left} position={[-(heavy?0.27:0.22),0.73,0]}>
        <Stone p={[0,0,0]} s={[heavy?0.14:0.11,0.12,0.13]} c={trim}/>
        <Block p={[0,-0.13,0]} s={[0.13,0.24,0.14]} c={armor}/>
        <Stone p={[0,-0.27,0.025]} s={[0.08,0.09,0.08]} c={stone}/>
        {!mage&&<Shield stone={stone} trim={trim} large={heavy}/>}
      </group>
      <group ref={right} position={[heavy?0.27:0.22,0.73,0]}>
        <Stone p={[0,0,0]} s={[heavy?0.14:0.11,0.12,0.13]} c={trim}/>
        <Block p={[0,-0.13,0]} s={[0.13,0.24,0.14]} c={armor}/>
        <Stone p={[0,-0.27,0.025]} s={[0.08,0.09,0.08]} c={stone}/>
        {mage?<Staff trim={trim} glow={glow}/>:heavy?<group position={[0,-0.2,0.13]}><Rod p={[0,0.1,0]} top={0.035} bottom={0.035} h={0.5} c={trim}/><Block p={[0,0.37,0]} s={[0.27,0.18,0.18]} c={armor}/></group>:<Sword metal={armor} trim={trim} large={royal}/>}
      </group>
      <Stone p={[0,0.91,0]} s={[0.13,0.16,0.13]} c={stone}/>
      <Block p={[0,0.96,-0.025]} s={[0.27,0.19,0.22]} c={armor}/>
      <Block p={[0,0.85,0.1]} s={[0.075,0.13,0.085]} c={armor}/>
      {[-1,1].map(x=><mesh key={x} position={[x*0.065,0.925,0.124]}><boxGeometry args={[0.075,0.025,0.025]}/><meshStandardMaterial color={glow} emissive={glow} emissiveIntensity={1.8}/></mesh>)}
      {royal?<group position={[0,1.065,0]}><Rod p={[0,0,0]} top={0.15} bottom={0.14} h={0.07} c={trim}/>{Array.from({length:type==='k'?4:6},(_,i)=>{const a=i*Math.PI*2/(type==='k'?4:6);return <mesh key={i} position={[Math.sin(a)*0.13,0.075,Math.cos(a)*0.13]}><coneGeometry args={[0.045,0.15,4]}/><meshStandardMaterial color={trim} metalness={0.5}/></mesh>;})}</group>:type==='b'?<mesh position={[0,1.13,0]}><coneGeometry args={[0.15,0.32,6]}/><meshStandardMaterial color={armor}/></mesh>:heavy?<group>{[-1,1].map(x=><Block key={x} p={[x*0.12,1.09,0]} s={[0.09,0.15,0.19]} c={trim}/>)}</group>:<Block p={[0,1.07,0]} s={[0.055,0.12,0.25]} c={trim}/>}
    </group>
  </group>;
}
