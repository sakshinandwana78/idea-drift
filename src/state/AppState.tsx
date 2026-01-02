import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

export type Idea = {
  id: string;
  text: string;
  tags: string[];
  createdAt: Date;
  audioUri?: string;
  imageUri?: string;
};

export type IdeaInput = {
  text: string;
  audioUri?: string;
  imageUri?: string;
};

type AppStateValue = {
  ideas: Idea[];
  addIdea: (input: IdeaInput) => void;
  getResurfacedWeekly: () => Idea[];
  autoTagIdea: (text: string) => string[];
  deleteIdea: (id: string) => void;
};

const AppStateContext = createContext<AppStateValue | undefined>(undefined);

const baseTags = [
  { key: 'video', tags: ['video', 'content', 'shorts', 'yt'] },
  { key: 'podcast', tags: ['podcast', 'audio', 'episode'] },
  { key: 'design', tags: ['design', 'ui', 'ux', 'layout'] },
  { key: 'dev', tags: ['code', 'dev', 'react', 'native', 'typescript'] },
  { key: 'marketing', tags: ['marketing', 'growth', 'seo'] },
  { key: 'story', tags: ['story', 'narrative', 'script'] },
  { key: 'brainstorm', tags: ['brainstorm', 'idea', 'concept'] },
  { key: 'product', tags: ['product', 'feature', 'roadmap'] },
];

export const AppStateProvider = ({ children }: { children: React.ReactNode }) => {
  const [ideas, setIdeas] = useState<Idea[]>([]);

  const autoTagIdea = useCallback((text: string): string[] => {
    const lower = text.toLowerCase();
    const detected = new Set<string>();
    baseTags.forEach(group => {
      if (group.tags.some(t => lower.includes(t))) {
        detected.add(group.key);
      }
    });
    if (/\bvoice|audio|mic|record\b/.test(lower)) detected.add('voice');
    if (/\bimage|screenshot|visual|thumbnail\b/.test(lower)) detected.add('image');
    const words = lower.match(/\b[a-z]{4,}\b/g) || [];
    words.slice(0, 3).forEach(w => detected.add(w));
    return Array.from(detected).slice(0, 12);
  }, []);

  const addIdea = useCallback(
    (input: IdeaInput) => {
      const tags = autoTagIdea(input.text);
      const newIdea: Idea = {
        id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
        text: input.text.trim(),
        tags,
        createdAt: new Date(),
        audioUri: input.audioUri,
        imageUri: input.imageUri,
      };
      setIdeas(prev => [newIdea, ...prev]);
    },
    [autoTagIdea]
  );

  const getResurfacedWeekly = useCallback((): Idea[] => {
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    const cutoff = Date.now() - sevenDaysMs;
    const older = ideas.filter(i => i.createdAt.getTime() < cutoff);
    const shuffled = [...older].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, 3);
  }, [ideas]);

  const deleteIdea = useCallback((id: string) => {
    setIdeas(prev => prev.filter(i => i.id !== id));
  }, []);

  const value = useMemo<AppStateValue>(
    () => ({ ideas, addIdea, getResurfacedWeekly, autoTagIdea, deleteIdea }),
    [ideas, addIdea, getResurfacedWeekly, autoTagIdea, deleteIdea]
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
};

export const useAppState = () => {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used within AppStateProvider');
  return ctx;
};
