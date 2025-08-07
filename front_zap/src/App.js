import { useEffect, useState } from 'react';
import './App.css';
import defaultImg from './assets/logo.png';
import sendIcon from './assets/send_icon.png';
import socketIO from 'socket.io-client';
const io = socketIO('http://localhost:4000');

function App() {
  const [name, setName] = useState("");
  const [photo, setPhoto] = useState(null);
  const [joined, setJoined] = useState(false);
  const [users, setUsers] = useState([]);
  const [contact, setContact] = useState(null);
  const [currentRoom, setCurrentRoom] = useState(null);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);

  useEffect(() => {
    io.on('users', list => setUsers(list));
    io.on('invite', ({ room, from }) => {
      setContact(from);
      setCurrentRoom(room);
      io.emit('acceptChat', { room });
      io.emit('getHistory', { room });
    });
    io.on('history', ({ room, history }) => {
      if (room === currentRoom) setMessages(history);
    });
    io.on('message', msg => {
      if (msg.room === currentRoom) setMessages(prev => [...prev, msg]);
    });
    return () => io.off();
  }, [currentRoom]);

  const handlePhotoChange = e => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => setPhoto(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const handleJoin = () => {
    if (name.trim()) {
      io.emit('join', { name, photo });
      setJoined(true);
    }
  };

  const startChat = other => {
    const room = [other, name].sort().join('--');
    setContact(other);
    setCurrentRoom(room);
    io.emit('startChat', other);
    io.emit('getHistory', { room });
  };

  const handleMessage = () => {
    if (message.trim() && currentRoom) {
      io.emit('message', { name, message, room: currentRoom });
      setMessage("");
    }
  };

  if (!joined) {
    return (
      <div className="login-container">
        <div className="login-card">
          <h2 className="login-title">Digite seu nome</h2>
          <input
            className="login-input"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="Seu nome"
          />
          
          <h2 className="login-title">Adicione sua foto</h2>
          <input
            type="file"
            accept="image/*"
            onChange={handlePhotoChange}
            className="login-photo-input"
          />
          <button className="login-button" onClick={handleJoin}>
            Entrar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className='container'>
      <div className='back-ground'></div>
      <div className='chat-container'>
        <div className='chat-contacts'>
          <div className='chat-options'></div>
          {users.filter(u => u.name !== name).map(u => {
            const room = [u.name, name].sort().join('--');
            const badge = u.unreadByRoom?.[room] ?? 0;
            const src = u.photo || defaultImg;
            return (
              <div key={u.name} className='chat-item' onClick={() => startChat(u.name)}>
                <img src={src} className='image-profile' alt='' />
                <div className='title-chat-container'>
                  <span className='title-message'>
                    {u.name}{badge > 0 && <span className='badge'>{badge}</span>}
                  </span>
                  <span className='last-message'>
                    {contact === u.name && messages.length
                      ? `${messages[messages.length - 1].from}: ${messages[messages.length - 1].message}`
                      : ''}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <div className='chat-messages'>
          <div className='chat-options'>
            <div className='chat-item'>
              <img src={defaultImg} className='image-profile' alt='' />
              <div className='title-chat-container'>
                <span className='title-message'>{contact || 'Sem chat selecionado'}</span>
                <span className='last-message'>
                  {users.filter(u => u.name !== name).map((u,i,arr)=>(
                    <span key={u.name}>{u.name}{i+1< arr.length? ', ': ''}</span>
                  ))}
                </span>
              </div>
            </div>
          </div>

          <div className='chat-messages-area'>
            {messages.map((msg, idx) => (
              <div key={idx}
                   className={msg.from === name
                     ? 'user-container-message right'
                     : 'user-container-message left'}>
                <div className={msg.from === name
                  ? 'user-my-message'
                  : 'user-other-message'}>
                  <div className='username'>{msg.from}</div>
                  <div className='message-text'>{msg.message}</div>
                  <small className='timestamp'>
                    {new Date(msg.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </small>
                </div>
              </div>
            ))}
          </div>

          <div className='chat-input-area'>
            <input
              className='chat-input'
              placeholder='Mensagem'
              value={message}
              onChange={e => setMessage(e.target.value)}
            />
            <img
              src={sendIcon}
              alt=''
              className='send-message-icon'
              onClick={handleMessage}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;