import React from 'react'
import {createRoot} from 'react-dom/client'
import AdminAudience from '../src/AdminAudience'
import '../src/index.css'
createRoot(document.getElementById('root')).render(<main className="p-4" dir="rtl"><AdminAudience canReadTickets={false}/></main>)
