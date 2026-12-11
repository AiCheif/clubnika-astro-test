import { getCliClient } from 'sanity/cli';

const client = getCliClient({ apiVersion: '2024-01-01' });

const doc = await client.fetch(`*[_type == "release" && slug.current == "okayannaya"][0]{ _id }`);
if (!doc?._id) {
  throw new Error('Документ релиза okayannaya не найден.');
}

const fields = {
  presave: 'https://band.link/dcUeW',
  boostyPrerelease: 'https://boosty.to/clubnika',
  presavePlatforms: [
    {
      _key: 'yandex',
      title: 'Яндекс Музыка',
      url: 'https://band.link/save-presave?type=yandex&bandlink_id=undefined&bandlink_hash=dcUeW&upc=4660285199996&redirectUrl=https://band.link/dcUeW',
      iconDomain: 'music.yandex.ru',
    },
    {
      _key: 'mts',
      title: 'КИОН Музыка',
      url: 'https://band.link/save-presave?type=mts&bandlink_id=undefined&bandlink_hash=dcUeW&upc=4660285199996&redirectUrl=https%3A%2F%2Fband.link%2FdcUeW',
      iconDomain: 'music.mts.ru',
    },
    {
      _key: 'vk',
      title: 'VK Музыка',
      url: 'https://band.link/save-presave?type=vkmusic&bandlink_id=undefined&bandlink_hash=dcUeW&upc=4660285199996&redirectUrl=https%3A%2F%2Fband.link%2FdcUeW',
      iconDomain: 'music.vk.com',
    },
    {
      _key: 'spotify',
      title: 'Spotify',
      url: 'https://accounts.spotify.com/authorize?response_type=code&client_id=b4a316c64a59474d976ffc5dbf6e25e0&scope=user-follow-modify%20user-read-email%20user-library-modify&redirect_uri=https://band.link/spotify&state=undefined%7Chttps%3A%2F%2Fband.link%2FdcUeW%7C4660285199996%7CdcUeW',
      iconDomain: 'spotify',
    },
    {
      _key: 'apple',
      title: 'Apple Music',
      url: 'https://band.link/dcUeW',
      iconDomain: 'music.apple.com',
    },
  ],
  snippetNew: {
    youtube: 'https://www.youtube.com/shorts/CehR7wqdMgI',
    vk: 'https://vk.ru/clip-211665841_456240307?c=1',
    tiktok: 'https://vt.tiktok.com/ZSsXh7M8N/',
  },
  snippetFirst: {
    youtube: 'https://youtube.com/shorts/4_LbOZCFSVM',
    vk: 'https://vk.ru/clip-211665841_456240296?c=1',
    tiktok: 'https://vt.tiktok.com/ZSsDpAdUt/',
  },
};

const draftId = `drafts.${doc._id}`;
const existingDraft = await client.getDocument(draftId);
if (existingDraft) {
  await client.patch(draftId).setIfMissing(fields).commit();
} else {
  const published = await client.getDocument(doc._id);
  const { _rev, _createdAt, _updatedAt, ...rest } = published;
  await client.createIfNotExists({
    ...rest,
    ...fields,
    _id: draftId,
  });
}

console.log('Готово! Ссылки BandLink, Boosty и сниппеты сохранены в черновик релиза «Окаянная» (без публикации).');
