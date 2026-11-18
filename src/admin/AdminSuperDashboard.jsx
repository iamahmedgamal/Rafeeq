import React from 'react';
// The new Super Control Dashboard Architecture

export default function AdminSuperDashboard() {
  return (
    <div className="min-h-screen bg-gray-900 text-white p-6 flex flex-col md:flex-row gap-6">
      {/* Sidebar: System Health & Quick Toggles */}
      <aside className="w-full md:w-64 bg-gray-800 p-4 rounded-xl shadow-lg">
        <h2 className="text-xl font-bold mb-4 text-green-400">System Health</h2>
        <div className="flex items-center gap-2 mb-4">
          <span className="w-3 h-3 rounded-full bg-green-500 animate-pulse"></span>
          <span>All Systems Operational</span>
        </div>
        {/* Feature Flags - Turn features on/off instantly */}
        <h3 className="font-semibold text-gray-400 mt-6 mb-2">Feature Flags</h3>
        <button className="w-full text-left p-2 bg-gray-700 rounded mb-2 hover:bg-gray-600">Toggle AI Images</button>
        <button className="w-full text-left p-2 bg-gray-700 rounded hover:bg-gray-600">Toggle Radio Background</button>
      </aside>

      {/* Main Content: Deep Analytics & User Control */}
      <main className="flex-1 flex flex-col gap-6">
        <header className="flex justify-between items-center bg-gray-800 p-4 rounded-xl shadow-lg">
          <h1 className="text-2xl font-bold">Rafeeq Super Control</h1>
          <div className="flex gap-4 text-sm text-gray-400">
            <span>Admin: iamahmedgamal.ag</span>
            <span>App: rafeeqapp.eg</span>
          </div>
        </header>

        {/* Analytics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-gray-800 p-6 rounded-xl shadow-lg border-t-4 border-blue-500">
            <h3 className="text-gray-400">Active Users</h3>
            <p className="text-3xl font-bold">4,209</p>
          </div>
          <div className="bg-gray-800 p-6 rounded-xl shadow-lg border-t-4 border-purple-500">
            <h3 className="text-gray-400">AI Automation Tasks (Free)</h3>
            <p className="text-3xl font-bold">128 / day</p>
          </div>
          <div className="bg-gray-800 p-6 rounded-xl shadow-lg border-t-4 border-green-500">
            <h3 className="text-gray-400">Community Posts</h3>
            <p className="text-3xl font-bold">892</p>
          </div>
        </div>
      </main>
    </div>
  );
}
