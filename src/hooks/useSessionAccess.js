import {useEffect,useState} from 'react';
import {useLocation} from 'react-router-dom';
import axios from 'axios';
import getConfigToken from '../services/getConfigToken';
export default function useSessionAccess(){
 const token=localStorage.getItem('token'); const {key}=useLocation();
 const [state,setState]=useState({token:null,data:null,error:false});
 useEffect(()=>{let live=true,seq=0; if(!token)return;
 const refresh=async()=>{const n=++seq;try{const {data}=await axios.get(`${import.meta.env.VITE_API_URL}/users/me/access`,getConfigToken());if(live&&n===seq)setState({token,key,data,error:false});}catch{if(live&&n===seq)setState({token,key,data:null,error:true});}};
 refresh();window.addEventListener('focus',refresh);
 return()=>{live=false;window.removeEventListener('focus',refresh);};},[token,key]);
 return token&&state.token===token&&state.key===key?state:{data:null,error:false};
}
