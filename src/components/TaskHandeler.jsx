import { useState, useEffect } from "react";
import { supabase } from "../supabase-client";

export default function TaskHandeler({ session }) {
  const [newTask, setNewTask] = useState({ title: "", description: "" });
  const [task, setTasks] = useState([]);
  const [newDescription, setNewDescription] = useState("");
  const [taskImage, setTaskImage] = useState(null);

  const uploadImage = async (file) => {
    const filePath = `${file.name}-${Date.now()}`;
    const { error } = await supabase.storage
      .from("tasks_images")
      .upload(filePath, file);

    if (error) {
      console.error("Error in uploading the file:", error.message);
      return null;
    }

    const { data } = await supabase.storage
      .from("tasks-images")
      .getPublicUrl(filePath);

    return data.publicUrl;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    let imageUrl = "";
    if (taskImage) {
      imageUrl = await uploadImage(taskImage);
    }
    const { error } = await supabase
      .from("tasks")
      .insert({ ...newTask, email: session.user.email, image_url: imageUrl });

    if (error) {
      console.log("Error in adding task", error.message);
      return;
    }
    setNewTask({ title: "", description: "" });
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      setTaskImage(e.target.files[0]);
    }
  };

  const fetchData = async () => {
    const { error, data } = await supabase
      .from("tasks")
      .select("*")
      .order("created_at", { ascending: true });

    if (error) {
      console.log("Error in reading table data", error.message);
      return;
    }
    setTasks(data);
  };

  const deleteTask = async (id) => {
    const { error, data } = await supabase.from("tasks").delete().eq("id", id);
    if (error) {
      console.log("Error in deleting task:", error);
      return;
    }
    console.log("Task deleted:", data);
  };

  const updateTask = async (id) => {
    const { error } = await supabase
      .from("tasks")
      .update({ description: newDescription })
      .eq("id", id);

    if (error) {
      console.log("Error in updating task:", error);
      return;
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    const channel = supabase.channel("tasks-channel");
    channel
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "tasks",
        },
        (payload) => {
          const newTask = payload.new;
          setTasks((prev) => [...prev, newTask]);
        }
      )
      .subscribe((status) => {
        console.log(`Subscription : ${status}`);
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return (
    <div style={{ maxWidth: "600px", margin: "0 auto", padding: "1rem" }}>
      <h2>Task Manager CRUD</h2>

      <form onSubmit={handleSubmit} style={{ marginBottom: "1rem" }}>
        <input
          type="text"
          placeholder="Task Title"
          style={{ width: "100%", marginBottom: "0.5rem", padding: "0.5rem" }}
          onChange={(e) => {
            setNewTask((prev) => ({ ...prev, title: e.target.value }));
          }}
        />
        <textarea
          placeholder="Task Description"
          style={{ width: "100%", marginBottom: "0.5rem", padding: "0.5rem" }}
          onChange={(e) => {
            setNewTask((prev) => ({ ...prev, description: e.target.value }));
          }}
        />

        <input type="file" accept="image/*" onChange={handleFileChange} />

        <button type="submit" style={{ padding: "0.5rem 1rem" }}>
          Add Task
        </button>
      </form>

      <ul style={{ listStyle: "none", padding: 0 }}>
        {task.map((t, k) => {
          return (
            <li
              key={k}
              style={{
                border: "1px solid #ccc",
                borderRadius: "4px",
                padding: "1rem",
                marginBottom: "0.5rem",
              }}
            >
              <div>
                <h3>{t.title}</h3>
                <p>{t.description}</p>
                <img style={{ height: 70 }} />
                <div>
                  <textarea
                    onChange={(e) => {
                      setNewDescription(e.target.value);
                    }}
                    placeholder="Updated description..."
                  />
                  <button
                    style={{ padding: "0.5rem 1rem", marginRight: "0.5rem" }}
                    onClick={() => {
                      updateTask(t.id);
                    }}
                  >
                    Edit
                  </button>
                  <button
                    style={{ padding: "0.5rem 1rem" }}
                    onClick={() => {
                      deleteTask(t.id);
                    }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
