import { useEffect, useState } from "react";
import TaskHandeler from "./components/TaskHandeler";
import { supabase } from "./supabase-client";
import { Auth } from "./components/Auth";

function App() {
  const [session, getSession] = useState();

  const fetchSession = async () => {
    const currentSession = await supabase.auth.getSession();
    getSession(currentSession.data.session);
  };

  const logout = async () => {
    await supabase.auth.signOut();
  };

  useEffect(() => {
    fetchSession();
    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        getSession(session);
      }
    );

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  return (
    <>
      {session ? (
        <>
          <TaskHandeler session={session} />
          <button onClick={logout}>Logout</button>
        </>
      ) : (
        <Auth />
      )}
    </>
  );
}

export default App;
