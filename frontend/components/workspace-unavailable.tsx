import { text as copy } from "../constants/text/common";
export default function WorkspaceUnavailable() {
  return <main className="workspace-unavailable">
    {copy.workspaceUnavailable} <a href="/login">{copy.returnToSignIn}</a>
  </main>;
}
