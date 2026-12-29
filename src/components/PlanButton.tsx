import { useRef } from 'react';
import { Plus, X } from 'lucide-react';
import type { PlannerTask } from '../astro/plannerTypes';

interface Props {
  date: string;
  title?: string;
  category?: PlannerTask['category'];
  disabled?: boolean;
  onSave: (title: string, category: PlannerTask['category'], date: string) => void;
}

export function PlanButton({ date, onSave, title, category, disabled }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const field = 'block mt-1.5 h-11 w-full min-w-0 rounded-xl glass-subtle px-3 text-base font-normal';
  return (
    <>
      <button type="button" className="astro-button" disabled={disabled} onClick={() => dialog.current?.showModal()}>
        {disabled ? 'Planned' : <><Plus size={16} /> Add plan</>}
      </button>
      <dialog ref={dialog} aria-label="Add plan" className="astro-dialog" onClose={e => e.currentTarget.querySelector('form')?.reset()}>
        <form key={date+title} className="space-y-5 text-sm font-semibold" onSubmit={e => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          const title = String(data.get('action')).trim();
          if (!title) return;
          onSave(title, data.get('category') as PlannerTask['category'], String(data.get('date')));
          dialog.current?.close();
        }}>
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl">Add a plan</h2>
            <button type="button" aria-label="Close plan form" className="astro-icon" onClick={() => dialog.current?.close()}><X size={18}/></button>
          </div>
          <label className="block">Plan of action
            <input autoFocus type="text" name="action" defaultValue={title} required pattern=".*\S.*" placeholder="What will you do?" className={field}/>
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="min-w-0">Date<input type="date" required name="date" className={field} defaultValue={date}/></label>
            <label className="min-w-0">Category
              <select name="category" defaultValue={category} className={field}>
                <option value="career">Career</option><option value="money">Money</option>
                <option value="health">Body</option><option value="remedy">Ritual</option>
                <option value="personal">Personal</option>
              </select>
            </label>
          </div>
          <div className="flex items-center justify-end gap-5 pt-2">
            <button type="button" onClick={() => dialog.current?.close()}>Cancel</button>
            <button type="submit" className="astro-button">Save plan</button>
          </div>
        </form>
      </dialog>
    </>
  );
}
