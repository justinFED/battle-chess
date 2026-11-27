export type WireMove={from:string;to:string;promotion?:string};
export type Session={code:string;side:'w'|'b';token:string};
export type RoomState={code:string;side:'w'|'b';joined:boolean;online:boolean;moves:WireMove[];ready:boolean;game:number;votes:string[]};
export async function request<T>(action:string,body:object):Promise<T>{
 const res=await fetch('/api/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 const data=await res.json();if(!res.ok)throw new Error(data.error||'Connection failed');return data as T;
}
