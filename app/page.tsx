import TrainingWorkspace from "./training-workspace";
import { getChatGPTUser } from "./chatgpt-auth";

export const dynamic = "force-dynamic";

export default async function Home() {
  const user = await getChatGPTUser();
  return (
    <TrainingWorkspace
      displayName={user?.displayName ?? "Program owner"}
      signedIn={Boolean(user)}
    />
  );
}
