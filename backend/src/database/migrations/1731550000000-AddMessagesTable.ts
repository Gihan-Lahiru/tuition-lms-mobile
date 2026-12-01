import { MigrationInterface, QueryRunner, Table, TableIndex } from 'typeorm';

export class AddMessagesTable1731550000000 implements MigrationInterface {
  name = 'AddMessagesTable1731550000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const hasTable = await queryRunner.hasTable('messages');
    if (!hasTable) {
      await queryRunner.createTable(
        new Table({
          name: 'messages',
          columns: [
            {
              name: 'id',
              type: 'varchar',
              length: '64',
              isPrimary: true,
            },
            {
              name: 'studentId',
              type: 'varchar',
              length: '64',
              isNullable: false,
            },
            {
              name: 'message',
              type: 'text',
              isNullable: false,
            },
            {
              name: 'adminReply',
              type: 'text',
              isNullable: true,
            },
            {
              name: 'status',
              type: 'varchar',
              length: '32',
              default: "'unread'",
            },
            {
              name: 'createdAt',
              type: 'datetime',
              default: 'CURRENT_TIMESTAMP',
            },
            {
              name: 'updatedAt',
              type: 'datetime',
              default: 'CURRENT_TIMESTAMP',
            },
          ],
        }),
        true,
      );

      await queryRunner.createIndex(
        'messages',
        new TableIndex({
          name: 'IDX_MESSAGES_STUDENT',
          columnNames: ['studentId'],
        }),
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('messages', true);
  }
}
