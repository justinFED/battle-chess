import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type { Group, PointLight } from 'three';

function Torch({x,z}:{x:number;z:number}) {
 const flame=useRef<Group>(null), light=useRef<PointLight>(null);
 useFrame(({clock})=>{const t=clock.elapsedTime+x*.7+z;const f=1+.13*Math.sin(t*11)+.07*Math.sin(t*23);if(flame.current){flame.current.scale.set(.95,f,.95);flame.current.rotation.z=.08*Math.sin(t*7);}if(light.current)light.current.intensity=13*f;});
 return <group position={[x,0,z]}>
 <mesh position={[0,1.1,0]}><cylinderGeometry args={[.09,.18,2.2,8]}/><meshStandardMaterial color="#443229" metalness={.5}/></mesh>
 <mesh position={[0,2.15,0]}><cylinderGeometry args={[.28,.12,.25,8]}/><meshStandardMaterial color="#47352a" metalness={.6}/></mesh>
 <group ref={flame} position={[0,2.35,0]}><mesh><coneGeometry args={[.22,.65,7]}/><meshBasicMaterial color="#ff8c37"/></mesh><mesh position={[0,-.09,0]}><coneGeometry args={[.12,.45,7]}/><meshBasicMaterial color="#ffe3a0"/></mesh></group>
 <pointLight ref={light} position={[0,2.5,0]} color="#ff9c4e" intensity={13} distance={9} decay={2}/>
 </group>;
}
function Pillar({x,z}:{x:number;z:number}) {
 return <group position={[x,-.35,z]}>
 {[.25,5.7].map(y=><mesh key={y} position={[0,y,0]}><boxGeometry args={[1.3,.5,1.3]}/><meshStandardMaterial color="#403c47" roughness={.92}/></mesh>)}
 {Array.from({length:10},(_,i)=><mesh key={i} position={[0,.78+i*.52,0]}><cylinderGeometry args={[.48,.48,.50,8]}/><meshStandardMaterial color={i%2?'#514b57':'#48434d'} roughness={.95}/></mesh>)}
 </group>;
}
export default function CastleArena(){
 return <group>
 <mesh rotation={[-Math.PI/2,0,0]} position={[0,-.37,0]} receiveShadow><planeGeometry args={[80,80]}/><meshStandardMaterial color="#25232c" roughness={.96}/></mesh>
 {Array.from({length:20},(_,i)=><group key={i}>
 <mesh position={[(i-9.5)*1.4,-.345,0]}><boxGeometry args={[.025,.012,28]}/><meshStandardMaterial color="#12131a"/></mesh>
 <mesh position={[0,-.345,(i-9.5)*1.4]}><boxGeometry args={[28,.012,.025]}/><meshStandardMaterial color="#12131a"/></mesh>
 </group>)}
 {[-12,12].flatMap(x=>[-12,0,12].map(z=><Pillar key={`${x}:${z}`} x={x} z={z}/>))}
 {[-7,7].flatMap(x=>[-6,6].map(z=><Torch key={`${x}:${z}`} x={x} z={z}/>))}
 {Array.from({length:5},(_,i)=><group key={i} position={[(i-2)*5.2,0,-16]}>
 <mesh position={[0,3.1,0]}><boxGeometry args={[5.15,6.8,.8]}/><meshStandardMaterial color="#393640" roughness={.95}/></mesh>
 <mesh position={[0,3.25,.43]}><boxGeometry args={[2.5,4.5,.08]}/><meshStandardMaterial color="#171925"/></mesh>
 <mesh position={[0,5.5,.46]} rotation={[0,0,Math.PI/4]}><boxGeometry args={[1.77,1.77,.09]}/><meshStandardMaterial color="#171925"/></mesh>
 <mesh position={[0,3.1,.53]}><boxGeometry args={[.065,4.3,.06]}/><meshBasicMaterial color="#64758a"/></mesh>
 </group>)}
 <mesh position={[0,7,-16]}><boxGeometry args={[27,.55,1.1]}/><meshStandardMaterial color="#49434e"/></mesh>
 </group>;
}
