// The deployment uses Node 24's built-in SQLite. The existing @types/node
// predates it; describe only the runtime methods used by the admin feature.
declare module 'node:sqlite' {
 type SQLValue=string|number|bigint|null|Uint8Array;
 interface StatementSync {
  run(...params:SQLValue[]):{changes:number|bigint;lastInsertRowid:number|bigint};
  get(...params:SQLValue[]):Record<string,SQLValue>|undefined;
  all(...params:SQLValue[]):Record<string,SQLValue>[];
 }
 export class DatabaseSync {
  constructor(path:string);
  exec(sql:string):void;
  prepare(sql:string):StatementSync;
 }
}
