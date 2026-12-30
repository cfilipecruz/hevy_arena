import {createContext,useContext} from 'react'

export const OwnerSession=createContext<string|undefined>(undefined)
export function continuityHeader(value?:string):Record<string,string>{
  return value?{'X-Arena-Continuity':value}:{}
}
export function useOwnerHeaders(){
  return continuityHeader(useContext(OwnerSession))
}
