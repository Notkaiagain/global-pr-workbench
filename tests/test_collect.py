import unittest
from tools.collect import parse_hits, parse_feed


class ImportTest(unittest.TestCase):
    def test_search(self):
        rows = parse_hits('{"hits":[{"url":"https://example.org/a","title":"Demo","created_at":"2026-01-01T00:00:00Z"},{"url":"file:///x","title":"Skip","created_at":"2026-01-01"}]}')
        self.assertEqual(rows, [dict(title='Demo', source='example.org',
                                     url='https://example.org/a', date='2026-01-01')])

    def test_feed(self):
        feed = b'<rss><channel><item><title>Demo</title><link>https://example.org/a</link><pubDate>Thu, 01 Jan 2026 00:00:00 GMT</pubDate></item></channel></rss>'
        self.assertEqual(parse_feed(feed)[0]['date'], '2026-01-01')

    def test_feed_encoding_and_declarations(self):
        for data in ('<rss/>'.encode('utf-16'), b'<!DOCTYPE rss><rss/>'):
            with self.assertRaises(ValueError):
                parse_feed(data)

    def test_link_filter(self):
        from tools.collect import convert
        urls = ['https://example.org/a?signature=test', 'https://example.org/b#private']
        items = convert(('Story', url, '2026-01-01') for url in urls)
        self.assertEqual([i['url'] for i in items], ['https://example.org/b'])

    def test_cancel_without_network(self):
        from unittest.mock import patch
        from tools.collect import main
        with patch('builtins.input', side_effect=['search', 'example', 'cancel']), \
                patch('tools.collect.build_opener') as opener:
            main()
            opener.assert_not_called()
