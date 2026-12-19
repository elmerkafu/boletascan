const paths={
shield:'M12 3 4 6v5q0 6 8 10 8-4 8-10V6Z M8.5 11.5l2.3 2.4 4.9-5',
lock:'M6 10h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2 M8 10V7a4 4 0 1 1 8 0v3m-4 5v1',
help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 5 2.2q-2 1.3-2 2.5M12 17h.01',
upload:'M12 16V3m-5 5 5-5 5 5M4 15v4q0 2 2 2h12q2 0 2-2v-4',
download:'M12 3v13m-5-5 5 5 5-5M4 16v3q0 2 2 2h12q2 0 2-2v-3',
camera:'M4 7h3l2-3h6l2 3h3q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V9q0-2 2-2 M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
receipt:'M5 2.5 8.5 5 12 2.5 15.5 5 19 2.5v19L15.5 19 12 21.5 8.5 19 5 21.5Z M9 10h6m-6 4h4',
trash:'M3 6h18m-15 0 1 15h10l1-15m-9 0V3h6v3m-5 5v5m4-5v5',
plus:'M12 5v14M5 12h14',x:'M6 6l12 12M6 18 18 6',arrow:'M9 5l7 7-7 7',
sample:'M6 3h9l5 5v11q0 2-2 2H6q-2 0-2-2V5q0-2 2-2M14 3v6h6M8 13h8m-8 4h5',
zoom:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0 M16 16l5 5M7 10.5h7m-3.5-3.5v7',
rotate:'M21 10a9 9 0 1 0-1.4 7M21 4v6h-6'
};
function icon(name){return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="'+paths[name]+'"/></svg>'}
document.querySelectorAll('[data-i]').forEach(i=>i.innerHTML=icon(i.dataset.i));
