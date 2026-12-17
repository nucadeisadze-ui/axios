import { useEffect, useState } from "react";
import axios from "axios";

const API_URL = "http://localhost:3000"; // ბექის მისამართი

export default function Users() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadUsers() {
      try {
        const res = await axios.get(`${API_URL}/user`, { signal: controller.signal });
        setUsers(res.data);
        setError("");
        setLoading(false);
      } catch (err) {
        if (axios.isCancel(err)) return;
        setError("მომხმარებლები ვერ ჩაიტვირთა. შეამოწმე, ჩართულია თუ არა სერვერი.");
        setLoading(false);
      }
    }

    loadUsers();
    return () => controller.abort();
  }, []);

  if (loading) return <p>იტვირთება...</p>;
  if (error) return <p role="alert">{error}</p>;

  return (
    <section>
      <h2>მომხმარებლები</h2>
      {users.length === 0 ? (
        <p>მომხმარებლები ჯერ არ არის.</p>
      ) : (
        <ul>
          {users.map((user) => (
            <li key={user._id}>
              <h3>{user.name}</h3>
              <p>{user.profession}</p>
              <p>{user.city}, {user.age} წლის</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
