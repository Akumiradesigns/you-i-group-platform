import SweepFeetModulePage from "../sweep-feet-module-page";
import AutosOrdersManager from "../autos-orders-manager";
export default function Page(){
 if(process.env.PORTAL_BUSINESS_SLUG==="autos")return <AutosOrdersManager/>;
 return <SweepFeetModulePage section="orders"/>;
}