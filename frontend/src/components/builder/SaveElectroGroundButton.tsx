import React, { useEffect, useState } from 'react';
import { Check, Save, X } from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext';
import { ElectroGroundMode, ElectroGroundProject } from '../../services/userProgressService';

interface SaveElectroGroundButtonProps {
  mode: ElectroGroundMode;
  defaultName: string;
  sourceTopicId?: string;
  sourceTopicTitle?: string;
  existingProjectId?: string;
  getPayload: () => { payload: string; componentCount: number };
  onSaved?: (project: ElectroGroundProject) => void;
}

export const SaveElectroGroundButton: React.FC<SaveElectroGroundButtonProps> = ({
  mode,
  defaultName,
  sourceTopicId,
  sourceTopicTitle,
  existingProjectId,
  getPayload,
  onSaved,
}) => {
  const { saveElectroGroundProject, user } = useAuth();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(defaultName);
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [savedProjectId, setSavedProjectId] = useState<string | undefined>(existingProjectId);

  useEffect(() => {
    setSavedProjectId(existingProjectId);
    setName(defaultName);
  }, [existingProjectId, defaultName]);

  const handleOpen = () => {
    setName((prev) => prev || defaultName);
    setOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    setSaving(true);
    try {
      const { payload, componentCount } = getPayload();
      const saved = await saveElectroGroundProject({
        id: savedProjectId,
        name: trimmed,
        description,
        mode,
        sourceTopicId,
        sourceTopicTitle,
        payload,
        componentCount,
      });
      setSavedProjectId(saved.id);
      setJustSaved(true);
      setOpen(false);
      onSaved?.(saved);
      setTimeout(() => setJustSaved(false), 2600);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={handleOpen}
        title="Save this circuit to Electro-Ground"
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all whitespace-nowrap cursor-pointer ${
          justSaved
            ? 'border-emerald-500/60 bg-emerald-500/20 text-emerald-800 dark:text-emerald-200'
            : 'border-cyan-500/45 bg-cyan-500/15 text-cyan-800 dark:text-cyan-200 hover:bg-cyan-500/25'
        }`}
      >
        {justSaved ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
        <span>{justSaved ? 'Saved!' : 'Save Project'}</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 backdrop-blur-sm p-4"
          onClick={() => setOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl glass-panel bg-white/95 dark:bg-slate-900/95 p-5 sm:p-6 space-y-4 shadow-2xl popover-enter"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-950 dark:text-white">
                  Save to Electro-Ground
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  {user
                    ? 'Saves to your cloud account so you can open it on any device.'
                    : 'Saves in Electro-Ground on this browser. Sign in anytime to sync across devices.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close save dialog"
                className="p-1 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3.5">
              <div className="space-y-1.5">
                <label
                  htmlFor="eg-project-name"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Project Name
                </label>
                <input
                  id="eg-project-name"
                  type="text"
                  required
                  maxLength={120}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., RC Low-Pass Filter + LED Indicator"
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-white dark:bg-slate-950/80 border border-slate-300 dark:border-white/15 text-slate-950 dark:text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="eg-project-desc"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Notes (optional)
                </label>
                <input
                  id="eg-project-desc"
                  type="text"
                  maxLength={240}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Component values or experiment goal"
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-white dark:bg-slate-950/80 border border-slate-300 dark:border-white/15 text-slate-950 dark:text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-white/10 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || !name.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 text-slate-950 text-xs font-bold hover:from-cyan-400 hover:to-emerald-400 disabled:opacity-50 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{saving ? 'Saving…' : 'Save Project'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
