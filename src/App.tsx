import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Text } from '@react-three/drei';
import { Chess } from 'chess.js';
import type { Square, Move, PieceSymbol } from 'chess.js';
import { useState, useRef, useEffect } from 'react';
import type { Group } from 'three';
import ChessWarrior from './components/warriors/ChessWarrior';
import BattleSequence, { squarePosition, victimSquare } from './components/combat/BattleSequence';
import './index.css';
import './combat.css';
import './arena.css';
import './online.css';
import { request } from './online';
import type { Session, RoomState } from './online';
import CastleArena from './components/environment/CastleArena';
import { unlockAudio, setAudioEnabled, playSound } from './components/environment/arenaAudio';

type Board=ReturnType<Chess['board']>;
const names:Record<string,string>={p:'Pawn',n:'Knight',b:'Bishop',r:'Rook',q:'Queen',k:'King'};
const symbols:Record<string,string>={p:'♟',n:'♞',b:'♝',r:'♜',q:'♛',k:'♚'};
const attackNames:Record<string,string>={p:'Sword slash',n:'Cavalry charge',b:'Arcane bolt',r:'Hammer smash',q:'Arcane burst',k:'Royal strike'};
function MovingPiece({move,onComplete}:{move:Move;onComplete:()=>void}){
 const ref=useRef<Group>(null), elapsed=useRef(0), finished=useRef(false);
 const from=squarePosition(move.from),to=squarePosition(move.to);
 const dx=to[0]-from[0],dz=to[2]-from[2];
 useFrame((_,delta)=>{if(!ref.current||finished.current)return;elapsed.current+=Math.min(delta,0.05);const p=Math.min(elapsed.current/0.85,1),e=p*p*(3-2*p);ref.current.position.set(from[0]+dx*e,from[1]+Math.sin(p*Math.PI)*(move.piece==='n'?0.85:0.04),from[2]+dz*e);if(p===1){finished.current=true;onComplete();}});
 return <group ref={ref} position={from}><ChessWarrior type={move.piece} color={move.color} moving facing={Math.atan2(dx,dz)}/></group>;
}
function ChessArena({board,selected,legalMoves,activeMove,checkedKing,lastMove,enabled,onSquareClick,onAnimationComplete}:{board:Board;selected:Square|null;legalMoves:Move[];activeMove:Move|null;checkedKing:Square|null;lastMove:Move|null;enabled:boolean;onSquareClick:(s:Square)=>void;onAnimationComplete:()=>void}){
 const combat=Boolean(activeMove?.captured);
 return <>
  <color attach="background" args={['#161520']}/><fog attach="fog" args={['#161520',15,37]}/>
  <ambientLight intensity={0.65}/><hemisphereLight args={['#c1c7df','#46302b',1.1]}/>
  <directionalLight position={[5,10,5]} intensity={2.0} color="#ffe0b6" castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-7} shadow-camera-right={7} shadow-camera-top={7} shadow-camera-bottom={-7}/>
  <directionalLight position={[-5,8,-5]} intensity={1.25} color="#aabce8"/>
  <CastleArena/>
  <mesh position={[0,-0.13,0]} receiveShadow><boxGeometry args={[8.8,0.3,8.8]}/><meshStandardMaterial color="#373044" roughness={0.65}/></mesh>
  <mesh position={[0,-0.22,0]}><boxGeometry args={[9,0.12,9]}/><meshStandardMaterial color="#80633e" metalness={0.55} roughness={0.4}/></mesh>
  {board.map((row,r)=>row.map((piece,c)=>{
    const square=('abcdefgh'[c]+(8-r)) as Square;
    const x=c-3.5,z=r-3.5,light=(r+c)%2===0;
    const legal=legalMoves.find(m=>m.to===square),capture=Boolean(legal?.captured),chosen=selected===square,check=checkedKing===square;
    let tile=light?'#c1a77d':'#463a50',emissive='#000000',strength=0;
    if(lastMove?.from===square||lastMove?.to===square)tile=light?'#b8a166':'#77613d';
    if(legal){tile='#397b58';emissive='#246a40';strength=0.4;}
    if(capture){tile='#963e47';emissive='#a52332';strength=0.5;}
    if(chosen){tile='#d4a640';emissive='#b78a18';strength=0.5;}
    if(check){tile='#b62b3b';emissive='#dc2030';strength=0.7;}
    const hidden=activeMove?.from===square||(activeMove?.captured&&victimSquare(activeMove)===square);
    return <group key={square} onClick={e=>{e.stopPropagation();if(enabled)onSquareClick(square);}}>
      <mesh position={[x,0.04,z]} receiveShadow><boxGeometry args={[0.99,0.16,0.99]}/><meshStandardMaterial color={tile} roughness={0.75} emissive={emissive} emissiveIntensity={strength}/></mesh>
      {legal&&!capture&&<mesh position={[x,0.132,z]} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[0.12,32]}/><meshBasicMaterial color="#9dffbe" transparent opacity={0.85}/></mesh>}
      {(chosen||capture)&&<mesh position={[x,0.14,z]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[0.37,0.43,48]}/><meshBasicMaterial color={capture?'#ff626c':'#ffe5a0'}/></mesh>}
      {piece&&!hidden&&<group position={[x,0.13,z]}><ChessWarrior type={piece.type} color={piece.color}/></group>}
    </group>;
  }))}
  {Array.from({length:8},(_,i)=><group key={i}><Text position={[i-3.5,0.04,4.23]} rotation={[-Math.PI/2,0,0]} fontSize={0.18} color="#e3c78f">{'abcdefgh'[i]}</Text><Text position={[-4.23,0.04,i-3.5]} rotation={[-Math.PI/2,0,0]} fontSize={0.18} color="#e3c78f">{String(8-i)}</Text></group>)}
  <OrbitControls makeDefault enabled={!combat} enableDamping dampingFactor={0.08} enablePan={false} minDistance={6} maxDistance={20} maxPolarAngle={Math.PI/2.05} target={[0,0,0]}/>
  {activeMove&&(combat?<BattleSequence key={activeMove.from+activeMove.to} move={activeMove} onComplete={onAnimationComplete}/>:<MovingPiece key={activeMove.from+activeMove.to} move={activeMove} onComplete={onAnimationComplete}/>)}
 </>;
}
export default function App(){
 const [chess]=useState(()=>new Chess());
 const lock=useRef(false);
 const [sound,setSound]=useState(true);
 const [started,setStarted]=useState(false),[board,setBoard]=useState<Board>(()=>chess.board());
 const [selected,setSelected]=useState<Square|null>(null),[legalMoves,setLegalMoves]=useState<Move[]>([]);
 const [activeMove,setActiveMove]=useState<Move|null>(null),[lastMove,setLastMove]=useState<Move|null>(null);
 const [history,setHistory]=useState<Move[]>([]),[promotionMoves,setPromotionMoves]=useState<Move[]>([]);
 const [turn,setTurn]=useState<'w'|'b'>('w'),[status,setStatus]=useState('Awaiting challenger');
 const [checkedKing,setCheckedKing]=useState<Square|null>(null),[gameOver,setGameOver]=useState(false);
 const [session,setSession]=useState<Session|null>(null),[room,setRoom]=useState<RoomState|null>(null);
 const [roomCode,setRoomCode]=useState(new URLSearchParams(location.search).get('room')||''),[networkError,setNetworkError]=useState(''),[busy,setBusy]=useState(false);
 const epoch=useRef(0), pending=useRef(false);
 useEffect(()=>{try{const saved=sessionStorage.getItem('battle-room');if(saved){const credentials=JSON.parse(saved) as Session;void request<RoomState>('state',credentials).then(r=>{chess.reset();for(const m of r.moves)chess.move(m);epoch.current=r.game;setLastMove(chess.history({verbose:true}).slice(-1)[0]??null);setSession(credentials);setRoom(r);setStarted(true);sync();}).catch(()=>sessionStorage.removeItem('battle-room'));}}catch{sessionStorage.removeItem('battle-room');}},[]);
 const canPlay=!session||(!!room?.joined&&room.online&&room.ready&&room.side===turn&&room.moves.length===history.length&&!busy&&!networkError);
 async function enterOnline(action:'create'|'join'){
  setBusy(true);setNetworkError('');try{const r=await request<RoomState&{token:string}>(action,{code:roomCode.trim().toUpperCase()});const credentials={code:r.code,side:r.side,token:r.token};chess.reset();epoch.current=r.game;sessionStorage.setItem('battle-room',JSON.stringify(credentials));setSession(credentials);setRoom(r);setStarted(true);void unlockAudio();sync();}catch(e){setNetworkError(String(e));}finally{setBusy(false);}
 }
 useEffect(()=>{if(!session)return;let stopped=false;let timer:ReturnType<typeof setTimeout>;async function poll(){try{const r=await request<RoomState>('state',session!);if(!stopped){setRoom(old=>old&&(old.game>r.game||(old.game===r.game&&old.moves.length>r.moves.length))?old:r);setNetworkError('');}}catch(e){if(!stopped)setNetworkError(String(e));}finally{if(!stopped)timer=setTimeout(poll,400);}}void poll();return()=>{stopped=true;clearTimeout(timer);};},[session]);
 useEffect(()=>{if(!session||!room||lock.current||pending.current)return;
  if(epoch.current!==room.game){epoch.current=room.game;chess.reset();setLastMove(null);setSelected(null);setLegalMoves([]);setPromotionMoves([]);sync();return;}
  const next=room.moves[history.length];if(next){try{const m=chess.moves({verbose:true}).find(m=>m.from===next.from&&m.to===next.to&&m.promotion===next.promotion);if(!m)throw Error('Game state mismatch');animateMove(m);}catch(e){setNetworkError(String(e));}}
  else if(!room.ready&&room.joined){void request<RoomState>('ack',{...session,game:room.game,ply:history.length}).catch(()=>{});}
 },[room,session,history,activeMove]);
 async function submitMove(move:Move){if(!session){animateMove(move);return;}if(!canPlay||pending.current||lock.current)return;pending.current=true;setBusy(true);setSelected(null);setLegalMoves([]);setPromotionMoves([]);try{const r=await request<RoomState>('move',{...session,game:epoch.current,ply:history.length,from:move.from,to:move.to,promotion:move.promotion});setRoom(r);}catch(e){setNetworkError(String(e));}finally{pending.current=false;setBusy(false);}}
 async function rematch(){if(!session)return;try{setRoom(await request<RoomState>('rematch',session));}catch(e){setNetworkError(String(e));}}
 function leave(){if(lock.current||pending.current)return;sessionStorage.removeItem('battle-room');location.href=location.pathname;}
 function sync(){
  const next=chess.board(),side=chess.turn(),army=side==='w'?'White Army':'Black Army';
  setBoard(next);setTurn(side);setHistory(chess.history({verbose:true}));
  setCheckedKing(chess.isCheck()?next.flat().find(p=>p?.type==='k'&&p.color===side)?.square??null:null);
  setGameOver(chess.isGameOver());
  if(chess.isCheckmate()){playSound('victory');setStatus(`${side==='w'?'Black Army':'White Army'} wins by checkmate!`);}
  else if(chess.isStalemate())setStatus('Draw — Stalemate');
  else if(chess.isInsufficientMaterial())setStatus('Draw — Insufficient material');
  else if(chess.isThreefoldRepetition())setStatus('Draw — Threefold repetition');
  else if(chess.isDraw())setStatus('The battle ends in a draw');
  else setStatus(chess.isCheck()?`${army} is in check!`:`${army}'s turn`);
 }
 function animateMove(move:Move){if(lock.current||gameOver)return;lock.current=true;if(!move.captured)playSound('step');setSelected(null);setLegalMoves([]);setPromotionMoves([]);setActiveMove(move);setStatus(move.captured?`${names[move.piece]} attacks ${names[move.captured]}`:`${names[move.piece]} advances`);}
 function completeMove(){if(!activeMove||!lock.current)return;try{const done=chess.move({from:activeMove.from,to:activeMove.to,...(activeMove.promotion?{promotion:activeMove.promotion}:{})});setLastMove(done);sync();}catch(err){console.error(err);sync();setStatus('Invalid move. Please try again.');}finally{lock.current=false;setActiveMove(null);}}
 function click(square:Square){if(!started||!canPlay||gameOver||lock.current||promotionMoves.length)return;if(square===selected){setSelected(null);setLegalMoves([]);return;}const dest=legalMoves.filter(m=>m.to===square);if(dest.length){if(dest.some(m=>m.promotion))setPromotionMoves(dest);else void submitMove(dest[0]);return;}const piece=chess.get(square);if(piece?.color===chess.turn()){playSound('select');setSelected(square);setLegalMoves(chess.moves({square,verbose:true}));}else{setSelected(null);setLegalMoves([]);}}
 function restart(){if(session){void rematch();return;}if(lock.current)return;chess.reset();setSelected(null);setLegalMoves([]);setActiveMove(null);setLastMove(null);setPromotionMoves([]);setStarted(true);sync();}
 function army(color:'w'|'b') {const captured=history.filter(m=>m.color===color&&m.captured);return <div className={`army-card ${color==='w'?'white-army':'black-army'} ${turn===color&&!gameOver?'active-army':''}`}><div className="army-symbol">{color==='w'?'♔':'♚'}</div><h2>{color==='w'?'WHITE':'BLACK'} ARMY</h2><span className="army-status">{gameOver?'BATTLE ENDED':turn===color?(session&&session.side!==color?'OPPONENT TURN':'YOUR TURN'):'WAITING'}</span><div className="captured-section"><p>CAPTURED PIECES</p><div className="capture-count">{captured.length}</div><div className="captured-pieces">{captured.map((m,i)=><span key={i} title={names[m.captured!]}>{symbols[m.captured!]}</span>)}</div></div></div>;}
 return <main className="game-container">
  <header className="game-header"><div><h1>BATTLE CHESS</h1><p>THE WIZARD'S ARENA</p></div><div className="header-actions"><div className={`game-status ${checkedKing?'danger':''}`}>{status}</div><button className="restart-button sound-toggle" aria-pressed={sound} onClick={()=>{void unlockAudio();setAudioEnabled(!sound);setSound(!sound);}}>SOUND {sound?'ON':'OFF'}</button>{session&&<button className="restart-button" onClick={leave} disabled={Boolean(activeMove)||busy}>LEAVE ROOM</button>}{started&&!session&&<button className="restart-button" onClick={restart} disabled={Boolean(activeMove)}>RESTART</button>}</div></header>
  <div className="game-layout"><aside className="player-panel">{army('w')}<div className="versus">VS</div>{army('b')}</aside>
  <section className="arena-container"><Canvas shadows camera={{position:[0,9,11],fov:43}} dpr={[1,1.5]}><ChessArena board={board} selected={selected} legalMoves={legalMoves} activeMove={activeMove} checkedKing={checkedKing} lastMove={lastMove} enabled={started&&canPlay&&!gameOver&&!activeMove&&!promotionMoves.length} onSquareClick={click} onAnimationComplete={completeMove}/></Canvas>
  {!started&&<div className="start-overlay"><h2>THE BATTLE AWAITS</h2><p>Two armies. One battlefield. Only one may claim victory.</p><button disabled={busy} onClick={()=>{void unlockAudio();setStarted(true);sync();}}>LOCAL TWO PLAYER</button><button disabled={busy} onClick={()=>void enterOnline('create')}>CREATE ONLINE ROOM</button><div className="room-join"><input aria-label="Room code" placeholder="ROOM CODE" value={roomCode} onChange={e=>setRoomCode(e.target.value)} maxLength={8}/><button disabled={busy||roomCode.trim().length!==8} onClick={()=>void enterOnline('join')}>JOIN ROOM</button></div>{networkError&&<p role="alert">{networkError}</p>}</div>}
  {session&&<div className="online-status"><strong>ROOM {session.code} · YOU ARE {session.side==='w'?'WHITE':'BLACK'}</strong><button onClick={()=>{const u=new URL(location.href);u.searchParams.set('room',session.code);if(navigator.clipboard)void navigator.clipboard.writeText(u.toString()).catch(()=>window.prompt('Copy invitation link',u.toString()));else window.prompt('Copy invitation link',u.toString());}}>COPY INVITE</button><span>{networkError||(!room?.joined?'Waiting for opponent':!room.online?'Opponent disconnected':!room.ready?'Synchronizing battle':turn===session.side?'Your turn':'Opponent turn')}</span></div>}{!!activeMove?.captured&&<div className="cinematic-banner"><span>CINEMATIC CAPTURE</span><strong>{attackNames[activeMove.piece]}</strong><small>{names[activeMove.piece]} vs {names[activeMove.captured]}</small></div>}
  {!!promotionMoves.length&&<div className="modal-overlay"><div className="game-modal"><h2>PAWN PROMOTION</h2><p>Choose your warrior's new form.</p><div className="promotion-options">{(['q','r','b','n'] as PieceSymbol[]).map(type=><button key={type} onClick={()=>{const m=promotionMoves.find(x=>x.promotion===type);if(m)void submitMove(m);}}><span>{symbols[type]}</span>{names[type]}</button>)}</div></div></div>}
  {gameOver&&<div className="modal-overlay"><div className="game-modal"><div className="victory-symbol">♚</div><h2>BATTLE ENDED</h2><p>{status}</p><button onClick={restart} disabled={!!session&&(!room?.ready||room.votes.includes(session.side))}>{session?(room?.votes.includes(session.side)?'WAITING FOR REMATCH':'REQUEST REMATCH'):'BATTLE AGAIN'}</button></div></div>}
  {started&&!gameOver&&!activeMove?.captured&&<div className="arena-guide">Click to select · Drag to rotate · Scroll to zoom</div>}
  </section><aside className="history-panel"><h2>BATTLE LOG</h2><div className="history-heading"><span>TURN</span><span>WHITE</span><span>BLACK</span></div><div className="history-list">{!history.length&&<p className="empty-history">The battle has yet to begin.</p>}{Array.from({length:Math.ceil(history.length/2)},(_,i)=><div className="history-row" key={i}><span>{i+1}.</span>{[history[i*2],history[i*2+1]].map((m,j)=><span key={j} className={m?.captured?'capture-move':''}>{m?.san??'—'}</span>)}</div>)}</div><div className="legend"><h3>BATTLE INDICATORS</h3>{[['selected','Selected warrior'],['legal','Available move'],['capture','Capture opportunity'],['check','King in danger']].map(([key,label])=><div key={key}><i className={`legend-${key}`}/>{label}</div>)}</div></aside></div>
  <footer className="game-footer"><span>THE WIZARD'S ARENA</span><span>{session?'ONLINE MULTIPLAYER':'LOCAL TWO PLAYER'}</span><span>MILESTONE VII</span></footer>
 </main>;
}
