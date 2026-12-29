// 프로젝트가 한글 폴더(문서) 안에 있으면 Studio가 수정 내용을 저장하지 못하는 문제를 우회.
// Studio가 파일 경로를 요청 헤더에 넣는데, 헤더에는 한글을 쓸 수 없어 \uXXXX 형태로 바꿔 보냄.
const KEY = 'x-remotion-source-revision';
if (typeof window !== 'undefined' && !window.__koreanPathFix) {
	window.__koreanPathFix = true;
	const original = window.fetch;
	window.fetch = function (input, init) {
		const value = init?.headers?.[KEY];
		if (typeof value === 'string') {
			const safe = value.replace(/[^\x00-\x7f]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
			init = {...init, headers: {...init.headers, [KEY]: safe}};
		}
		return original.call(this, input, init);
	};
}
