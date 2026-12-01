import { useState, useEffect } from 'react';
import { fetchCameras, fetchCameraGroups, logCameraView } from '../services/api';
import type { CameraConfiguration, CameraGroup } from '../types';
import { Video, Camera, MapPin, Clock, Shield, Eye, Maximize2, Wifi, WifiOff } from 'lucide-react';
import { motion } from 'framer-motion';

const statusColors: Record<string, string> = {
  online: 'text-spider-success',
  offline: 'text-spider-error',
  connecting: 'text-spider-orange',
  error: 'text-spider-error',
  access_restricted: 'text-spider-text-muted',
};

const statusBg: Record<string, string> = {
  online: 'bg-spider-success/20 border-spider-success/40',
  offline: 'bg-spider-error/20 border-spider-error/40',
  connecting: 'bg-spider-orange/20 border-spider-orange/40',
  error: 'bg-spider-error/20 border-spider-error/40',
  access_restricted: 'bg-spider-surface-2 border-spider-border',
};

export function VideoIntelligencePage() {
  const [cameras, setCameras] = useState<CameraConfiguration[]>([]);
  const [groups, setGroups] = useState<CameraGroup[]>([]);
  const [selectedCamera, setSelectedCamera] = useState<CameraConfiguration | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [viewingCamera, setViewingCamera] = useState<CameraConfiguration | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [camData, groupData] = await Promise.all([fetchCameras(), fetchCameraGroups()]);
      setCameras(camData);
      setGroups(groupData);
    } catch (e) {
      console.error('Failed to load cameras:', e);
    } finally {
      setLoading(false);
    }
  };

  const filteredCameras = selectedGroup
    ? cameras.filter(c => c.group_id === selectedGroup)
    : cameras;

  const handleViewCamera = async (camera: CameraConfiguration) => {
    try {
      await logCameraView(camera.id);
      setViewingCamera(camera);
    } catch (e) {
      console.error('Failed to log camera view:', e);
    }
  };

  return (
    <div className="flex-1 flex overflow-hidden">
      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-spider-border bg-spider-surface">
          <div className="flex items-center gap-3">
            <Video className="w-5 h-5 text-spider-crimson" />
            <div>
              <h1 className="text-sm font-bold text-spider-text tracking-wider">VIDEO INTELLIGENCE</h1>
              <p className="text-[10px] text-spider-text-muted">Authorized camera feeds and monitoring</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-spider-text-dim font-mono">
              {cameras.filter(c => c.status === 'online').length}/{cameras.length} ONLINE
            </span>
            {cameras.some(c => c.is_simulated) && (
              <span className="simulated-badge">SIMULATED FEEDS</span>
            )}
          </div>
        </div>

        {/* Group filter */}
        <div className="flex items-center gap-2 px-4 py-2 border-b border-spider-border bg-spider-surface/50">
          <button
            onClick={() => setSelectedGroup(null)}
            className={`px-3 py-1 text-xs font-mono rounded-sm border transition-colors ${
              selectedGroup === null
                ? 'bg-spider-crimson/20 border-spider-crimson/40 text-spider-crimson'
                : 'bg-spider-bg border-spider-border text-spider-text-dim hover:border-spider-crimson/30'
            }`}
          >
            All Cameras
          </button>
          {groups.map(group => (
            <button
              key={group.id}
              onClick={() => setSelectedGroup(group.id)}
              className={`px-3 py-1 text-xs font-mono rounded-sm border transition-colors ${
                selectedGroup === group.id
                  ? 'bg-spider-crimson/20 border-spider-crimson/40 text-spider-crimson'
                  : 'bg-spider-bg border-spider-border text-spider-text-dim hover:border-spider-crimson/30'
              }`}
            >
              {group.name}
            </button>
          ))}
        </div>

        {/* Camera grid */}
        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="w-8 h-8 border-2 border-spider-crimson/30 border-t-spider-crimson rounded-full animate-spin" />
            </div>
          ) : filteredCameras.length === 0 ? (
            <div className="text-center py-12 text-spider-text-muted">
              <Camera className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="text-sm">No cameras found.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredCameras.map((camera) => (
                <motion.div
                  key={camera.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`panel rounded-sm border overflow-hidden ${statusBg[camera.status] || 'border-spider-border'}`}
                >
                  {/* Camera preview area */}
                  <div className="aspect-video bg-spider-bg relative flex items-center justify-center">
                    {camera.is_simulated ? (
                      <div className="text-center">
                        <div className="w-12 h-12 bg-spider-surface-2 rounded-sm flex items-center justify-center mx-auto mb-2">
                          <Video className="w-6 h-6 text-spider-text-muted" />
                        </div>
                        <p className="text-[10px] text-spider-text-muted font-mono">SIMULATED CCTV FEED</p>
                      </div>
                    ) : camera.status === 'online' ? (
                      <div className="text-center">
                        <div className="w-12 h-12 bg-spider-surface-2 rounded-sm flex items-center justify-center mx-auto mb-2">
                          <Video className="w-6 h-6 text-spider-text-muted" />
                        </div>
                        <p className="text-[10px] text-spider-text-muted font-mono">LIVE FEED</p>
                      </div>
                    ) : (
                      <div className="text-center">
                        <div className="w-12 h-12 bg-spider-surface-2 rounded-sm flex items-center justify-center mx-auto mb-2">
                          {camera.status === 'offline' ? (
                            <WifiOff className="w-6 h-6 text-spider-error" />
                          ) : (
                            <Wifi className="w-6 h-6 text-spider-orange" />
                          )}
                        </div>
                        <p className="text-[10px] text-spider-text-muted font-mono">{camera.status.toUpperCase()}</p>
                      </div>
                    )}

                    {/* Status indicator */}
                    <div className={`absolute top-2 right-2 px-2 py-0.5 rounded-sm text-[9px] font-mono ${statusColors[camera.status]}`}>
                      {camera.status.toUpperCase()}
                    </div>

                    {/* View button */}
                    {camera.status === 'online' && (
                      <button
                        onClick={() => handleViewCamera(camera)}
                        className="absolute bottom-2 right-2 p-1.5 bg-spider-bg/80 border border-spider-border rounded-sm hover:border-spider-crimson/50 transition-colors"
                      >
                        <Maximize2 className="w-3.5 h-3.5 text-spider-text-dim" />
                      </button>
                    )}
                  </div>

                  {/* Camera info */}
                  <div className="p-3">
                    <h3 className="text-xs font-medium text-spider-text mb-1 truncate">{camera.name}</h3>
                    <div className="flex items-center gap-3 text-[10px] text-spider-text-muted">
                      {camera.approximate_location && (
                        <span className="flex items-center gap-1 truncate">
                          <MapPin className="w-3 h-3" />
                          {camera.approximate_location}
                        </span>
                      )}
                      {camera.last_connection && (
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {new Date(camera.last_connection).toLocaleTimeString('en-IN', { hour12: false })}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-2">
                      <span className="text-[9px] text-spider-text-muted font-mono">{camera.stream_type.toUpperCase()}</span>
                      <span className={`text-[9px] font-mono ${camera.auth_status === 'authorized' ? 'text-spider-success' : 'text-spider-error'}`}>
                        {camera.auth_status.toUpperCase()}
                      </span>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Camera detail panel */}
      {selectedCamera && (
        <div className="w-80 border-l border-spider-border bg-spider-surface overflow-y-auto">
          <div className="p-4">
            <h2 className="text-sm font-bold text-spider-text mb-4">Camera Details</h2>
            <div className="space-y-3">
              <div>
                <p className="text-[10px] text-spider-text-muted uppercase">Name</p>
                <p className="text-sm text-spider-text">{selectedCamera.name}</p>
              </div>
              {selectedCamera.approximate_location && (
                <div>
                  <p className="text-[10px] text-spider-text-muted uppercase">Location</p>
                  <p className="text-sm text-spider-text">{selectedCamera.approximate_location}</p>
                </div>
              )}
              <div>
                <p className="text-[10px] text-spider-text-muted uppercase">Status</p>
                <p className={`text-sm font-mono ${statusColors[selectedCamera.status]}`}>
                  {selectedCamera.status.toUpperCase()}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-spider-text-muted uppercase">Stream Type</p>
                <p className="text-sm text-spider-text">{selectedCamera.stream_type.toUpperCase()}</p>
              </div>
              <div>
                <p className="text-[10px] text-spider-text-muted uppercase">Authorization</p>
                <p className={`text-sm font-mono ${selectedCamera.auth_status === 'authorized' ? 'text-spider-success' : 'text-spider-error'}`}>
                  {selectedCamera.auth_status.toUpperCase()}
                </p>
              </div>
              {selectedCamera.last_connection && (
                <div>
                  <p className="text-[10px] text-spider-text-muted uppercase">Last Connection</p>
                  <p className="text-sm text-spider-text">{new Date(selectedCamera.last_connection).toLocaleString('en-IN')}</p>
                </div>
              )}
              <div>
                <p className="text-[10px] text-spider-text-muted uppercase">Health</p>
                <p className="text-sm text-spider-text">{selectedCamera.health_status}</p>
              </div>
            </div>

            {selectedCamera.is_simulated && (
              <div className="mt-4 p-3 bg-spider-orange/10 border border-spider-orange/30 rounded-sm">
                <p className="text-[10px] text-spider-orange font-mono">SIMULATED CCTV FEED - NOT REAL FOOTAGE</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Full-screen viewer modal */}
      {viewingCamera && (
        <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center" onClick={() => setViewingCamera(null)}>
          <div className="w-full max-w-4xl aspect-video bg-spider-bg rounded-sm overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="w-full h-full flex items-center justify-center">
              {viewingCamera.is_simulated ? (
                <div className="text-center">
                  <div className="w-20 h-20 bg-spider-surface-2 rounded-sm flex items-center justify-center mx-auto mb-4">
                    <Video className="w-10 h-10 text-spider-text-muted" />
                  </div>
                  <p className="text-sm text-spider-text-dim font-mono mb-2">SIMULATED CCTV FEED</p>
                  <p className="text-xs text-spider-text-muted">{viewingCamera.name}</p>
                  <p className="text-[10px] text-spider-orange mt-2 font-mono">NOT REAL FOOTAGE - DEMO ONLY</p>
                </div>
              ) : (
                <div className="text-center">
                  <div className="w-20 h-20 bg-spider-surface-2 rounded-sm flex items-center justify-center mx-auto mb-4">
                    <Video className="w-10 h-10 text-spider-text-muted" />
                  </div>
                  <p className="text-sm text-spider-text-dim">Live feed not available in demo mode</p>
                </div>
              )}
            </div>
          </div>
          <button
            onClick={() => setViewingCamera(null)}
            className="absolute top-4 right-4 p-2 bg-spider-surface border border-spider-border rounded-sm text-spider-text-dim hover:text-spider-text"
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}
