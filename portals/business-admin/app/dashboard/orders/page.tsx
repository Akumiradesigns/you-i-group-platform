import SweepFeetModulePage from "../sweep-feet-module-page";
import AutosOrdersManager from "../autos-orders-manager";
export default async function Page({searchParams}:{searchParams:Promise<{business?:string}>}){
 const params=await searchParams;
 if(process.env.PORTAL_BUSINESS_SLUG==="autos"||params.business==="autos")return <AutosOrdersManager/>;
 return <SweepFeetModulePage section="orders"/>;
}