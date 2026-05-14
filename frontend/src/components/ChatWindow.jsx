import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Send, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function ChatWindow({ requestId, onClose, title }) {
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const { user, loading } = useAuth();
    const messagesEndRef = useRef(null);

    if (loading) return <div style={{ position: 'fixed', bottom: '20px', right: '20px', padding: '1rem', background: 'white', border: '1px solid black' }}>Loading...</div>;
    if (!user) return <div style={{ position: 'fixed', bottom: '20px', right: '20px', padding: '1rem', background: 'white', border: '1px solid red' }}>Error: Not logged in</div>;
    // Auto-scroll to bottom when messages change
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const fetchMessages = async () => {
        if (!requestId) return;
        try {
            const res = await axios.get(`http://localhost:8080/api/chat/request/${requestId}`);
            setMessages(res.data);
        } catch (error) {
            console.error("Failed to fetch messages", error);
        }
    };

    useEffect(() => {
        fetchMessages();
        const interval = setInterval(fetchMessages, 3000); // Poll every 3 seconds
        return () => clearInterval(interval);
    }, [requestId]);

    const handleSend = async (e) => {
        e.preventDefault();
        if (!newMessage.trim()) return;

        try {
            await axios.post('http://localhost:8080/api/chat', {
                requestId: requestId, // Ensure this matches backend expectation
                content: newMessage
            });
            setNewMessage('');
            fetchMessages(); // Immediate fetch after send
        } catch (error) {
            console.error("Failed to send message", error);
            alert("Failed to send message");
        }
    };

    return (
        <div className="card" style={{
            position: 'fixed', bottom: '20px', right: '20px',
            width: '350px', height: '500px',
            display: 'flex', flexDirection: 'column',
            padding: 0, overflow: 'hidden', zIndex: 1000,
            backgroundColor: 'white', // Ensure background is white
            boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)'
        }}>
            {/* Header */}
            <div style={{
                padding: '1rem', borderBottom: '1px solid var(--border-color)',
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                backgroundColor: 'var(--primary-color)', color: 'white'
            }}>
                <h3 style={{ fontSize: '1rem', fontWeight: '600' }}>{title || 'Chat'}</h3>
                <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer' }}>
                    <X size={18} />
                </button>
            </div>

            {/* Messages */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', backgroundColor: '#f9fafb' }}>
                {messages.map((msg) => {
                    const isMe = msg.senderId === user.id;
                    return (
                        <div key={msg.id} style={{
                            alignSelf: isMe ? 'flex-end' : 'flex-start',
                            maxWidth: '80%',
                            backgroundColor: isMe ? 'var(--primary-color)' : 'white',
                            color: isMe ? 'white' : 'var(--text-main)',
                            padding: '0.5rem 0.75rem',
                            borderRadius: '0.5rem',
                            borderBottomRightRadius: isMe ? 0 : '0.5rem',
                            borderBottomLeftRadius: isMe ? '0.5rem' : 0,
                            boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
                            border: isMe ? 'none' : '1px solid var(--border-color)'
                        }}>
                            {!isMe && <div style={{ fontSize: '0.7rem', color: '#6b7280', marginBottom: '2px' }}>{msg.senderName}</div>}
                            <div>{msg.content}</div>
                            <div style={{ fontSize: '0.65rem', opacity: 0.7, textAlign: 'right', marginTop: '2px' }}>
                                {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </div>
                        </div>
                    );
                })}
                <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <form onSubmit={handleSend} style={{ padding: '0.75rem', borderTop: '1px solid var(--border-color)', display: 'flex', gap: '0.5rem', backgroundColor: 'white' }}>
                <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Type a message..."
                    style={{ flex: 1, padding: '0.5rem', borderRadius: '0.375rem', border: '1px solid var(--border-color)' }}
                />
                <button type="submit" className="btn btn-primary" style={{ padding: '0.5rem' }}>
                    <Send size={18} />
                </button>
            </form>
        </div>
    );
}
