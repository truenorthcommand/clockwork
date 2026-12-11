import {env} from "cloudflare:workers";
import {dispatch} from "../../../server/store.mjs";
export const dynamic="force-dynamic";
export const GET=(r:Request)=>dispatch(r,env.DB,"matthew.cottam48@gmail.com");
export const POST=GET;
