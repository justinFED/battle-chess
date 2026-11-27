import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Group, Mesh, Vector3, Quaternion, MathUtils } from 'three';
import type { Move, Square } from 'chess.js';
import ChessWarrior from '../warriors/ChessWarrior';
import Destruction from './Destruction';
import { playSound } from '../environment/arenaAudio';

export function squarePosition(square: Square): [number, number, number] {
  return [square.charCodeAt(0)-97-3.5,0.13,8-Number(square[1])-3.5];
}
export function victimSquare(move: Move): Square {
  return move.flags.includes('e') ? (move.to[0]+move.from[1]) as Square : move.to;
}
const ease=(x:number)=>{x=MathUtils.clamp(x,0,1);return x*x*(3-2*x);};
export default function BattleSequence({move,onComplete}:{move:Move;onComplete:()=>void}) {
  const actor=useRef<Group>(null), defender=useRef<Group>(null);
  const flash=useRef<Mesh>(null), wave=useRef<Mesh>(null), bolt=useRef<Mesh>(null);
  const time=useRef(0), finished=useRef(false), attack=useRef(0);
  const [walking,setWalking]=useState(true);
  const walkingRef=useRef(true);
  const {camera,controls}=useThree();
  const orbit=controls as unknown as {target:Vector3;update:()=>void}|null;
  const saved=useRef<{position:Vector3;rotation:Quaternion;target:Vector3}|null>(null);
  const from=useMemo(()=>new Vector3(...squarePosition(move.from)),[move.from]);
  const to=useMemo(()=>new Vector3(...squarePosition(move.to)),[move.to]);
  const victim=useMemo(()=>new Vector3(...squarePosition(victimSquare(move))),[move]);
  const direction=useMemo(()=>victim.clone().sub(from).normalize(),[from,victim]);
  const side=useMemo(()=>new Vector3(direction.z,0,-direction.x),[direction]);
  const magic=move.piece==='b'||move.piece==='q';
  const distance=from.distanceTo(victim);
  const approach=useMemo(()=>victim.clone().addScaledVector(direction,-Math.min(distance*0.8,magic?1.65:0.67)),[victim,direction,distance,magic]);
  const facing=Math.atan2(direction.x,direction.z);
  const tint=move.piece==='k'?'#ffd477':magic?(move.color==='w'?'#76dbff':'#c292ff'):'#ffb976';
  useEffect(()=>{saved.current={position:camera.position.clone(),rotation:camera.quaternion.clone(),target:orbit?.target.clone()??new Vector3()};return()=>{const s=saved.current;if(s){camera.position.copy(s.position);camera.quaternion.copy(s.rotation);orbit?.target.copy(s.target);orbit?.update();}};},[camera,orbit]);
  useFrame((_,delta)=>{
    if(finished.current||!actor.current)return;
    const previous=time.current;
    const t=time.current+=Math.min(delta,0.05);
    if(previous<.45&&t>=.45)playSound('step');
    if(previous<1.95&&t>=1.95)playSound(magic?'magic':'strike');
    if(previous<2.32&&t>=2.32)playSound('impact',move.piece==='r');
    const walkingNow=t<1.55||t>=3.25&&t<4.15;
    if(walkingRef.current!==walkingNow){walkingRef.current=walkingNow;setWalking(walkingNow);}
    const p=ease((t-0.25)/1.3);
    actor.current.position.copy(from).lerp(approach,p);
    if(move.piece==='n'&&t<1.55)actor.current.position.y+=Math.sin(p*Math.PI)*0.48;
    attack.current=t>=1.55&&t<2.65?MathUtils.clamp((t-1.55)/1.1,0,1):0;
    if(t>=3.25)actor.current.position.copy(approach).lerp(to,ease((t-3.25)/0.9));
    if(defender.current){defender.current.visible=t<2.32;defender.current.rotation.z=t>2.16?-0.25*ease((t-2.16)/0.16):0;}
    if(bolt.current){bolt.current.visible=magic&&t>=1.95&&t<2.32;bolt.current.position.copy(approach).lerp(victim,ease((t-1.95)/0.37));bolt.current.position.y+=0.78;}
    const age=t-2.32;
    if(flash.current){flash.current.visible=age>=0&&age<0.28;flash.current.scale.setScalar(Math.max(0.01,Math.sin(MathUtils.clamp(age/0.28,0,1)*Math.PI)*(magic?0.85:0.48)));}
    if(wave.current){wave.current.visible=age>=0&&age<0.75;wave.current.scale.setScalar(0.15+Math.max(0,age)*(move.piece==='r'?3.4:2.3));const mat=wave.current.material as import('three').MeshBasicMaterial;mat.opacity=Math.max(0,1-age/0.75);}
    const s=saved.current;
    if(s){const focus=actor.current.position.clone().lerp(victim,0.53);focus.y=0.62;const close=focus.clone().addScaledVector(side,3.0).addScaledVector(direction,-1.5);close.y+=1.65;const blend=ease(t/0.65)*(1-ease((t-3.85)/1.05));camera.position.copy(s.position).lerp(close,blend);if(age>=0&&age<0.32){const shake=(1-age/0.32)*0.19;camera.position.x+=Math.sin(age*95)*shake;camera.position.y+=Math.cos(age*83)*shake;}const target=s.target.clone().lerp(focus,blend);orbit?.target.copy(target);camera.lookAt(target);}
    if(t>=4.9){finished.current=true;onComplete();}
  });
  const enemy=move.color==='w'?'b':'w';
  return <>
    <group ref={actor} position={from}><ChessWarrior type={move.piece} color={move.color} moving={walking} facing={facing} attack={attack}/></group>
    <group ref={defender} position={victim}><ChessWarrior type={move.captured??'p'} color={enemy} facing={facing+Math.PI}/></group>
    <mesh ref={bolt} visible={false}><sphereGeometry args={[0.14,12,12]}/><meshBasicMaterial color={tint}/></mesh>
    <mesh ref={flash} visible={false} position={[victim.x,0.8,victim.z]}><icosahedronGeometry args={[1,1]}/><meshBasicMaterial color={tint} transparent opacity={0.8}/></mesh>
    <mesh ref={wave} visible={false} position={[victim.x,0.16,victim.z]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[0.82,1,48]}/><meshBasicMaterial color={tint} transparent opacity={0.9} depthWrite={false}/></mesh>
    <Destruction clock={time} origin={[victim.x,victim.y,victim.z]} color={enemy} tint={tint} heavy={move.piece==='r'}/>
  </>;
}
