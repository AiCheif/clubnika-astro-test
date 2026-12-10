structureTool({
  structure: (S) =>
    S.list()
      .title('Контент сайта')
      .items([
        S.listItem()
          .title('Страница «Обо мне»')
          .id('aboutPage')
          .child(
            S.document()
              .schemaType('aboutPage')
              .documentId('aboutPage')
          ),
        S.divider(),
        ...S.documentTypeListItems().filter(
          (item) => item.getId() !== 'aboutPage'
        ),
      ]),
}),