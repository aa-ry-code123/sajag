import { tr } from '@sajag/shared';
import { store, useLang } from '../state/store';
import { Logo } from '../components/Logo';
import { LangSelect } from './Landing';

/** Parents' guide to the SAJAG Companion browser extension: what it does, download, install, pair. */
export function ExtensionPage() {
  const lang = useLang();
  return (
    <div className="screen">
      <div className="topbar-mini"><LangSelect /></div>
      <article className="card ext-card">
        <div className="row auth-brand"><Logo size={40} /><span>SAJAG</span></div>
        <h2>{tr('extPageTitle', lang)}</h2>
        <p className="ext-lead">{tr('extPageLead', lang)}</p>
        <a className="btn block" href={`${import.meta.env.BASE_URL}sajag-companion.zip`} download>{tr('extDownload', lang)}</a>
        <h3>{tr('extInstallT', lang)}</h3>
        <ol className="ext-steps">
          {(['extStep1', 'extStep2', 'extStep3', 'extStep4', 'extStep5'] as const).map((k) => <li key={k}>{tr(k, lang)}</li>)}
        </ol>
        <p className="note">{tr('extNote', lang)}</p>
        <div className="row" style={{ justifyContent: 'center' }}>
          <button type="button" className="link" onClick={() => store.set({ route: 'landing' })}>{tr('back', lang)}</button>
        </div>
      </article>
    </div>
  );
}
