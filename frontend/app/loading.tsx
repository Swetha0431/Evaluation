import { text as copy } from "../constants/text/common";
export default function Loading() {
  return <main className="route-loading" role="status"><span aria-hidden="true"/> {copy.loadingRolewise}</main>;
}
