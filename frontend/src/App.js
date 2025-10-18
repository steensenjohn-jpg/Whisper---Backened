import "./App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import AudioEditor from "./components/AudioEditor";
import { Toaster } from "./components/ui/sonner";

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<AudioEditor />} />
        </Routes>
      </BrowserRouter>
      <Toaster />
    </div>
  );
}

export default App;
