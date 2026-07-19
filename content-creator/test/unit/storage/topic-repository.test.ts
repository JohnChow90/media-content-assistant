/**
 * TopicRepository 测试
 *
 * 验证 Repository 抽象层的 CRUD 操作在 localStorage 后端中的正确性。
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { TopicRepository } from '@/lib/storage/repositories';
import { TopicStatus } from '@/lib/constants/status';

describe('TopicRepository', () => {
  let repo: TopicRepository;

  beforeEach(() => {
    localStorage.clear();
    repo = new TopicRepository();
  });

  describe('create & getAll', () => {
    it('创建选题并读取', async () => {
      const topic = await repo.create({
        title: '测试选题',
        description: '测试描述',
        platform: 'wechat',
      });
      expect(topic).toHaveProperty('id');
      expect(topic.title).toBe('测试选题');
      expect(topic.status).toBe(TopicStatus.Idea);

      const all = await repo.getAll();
      expect(all).toHaveLength(1);
      expect(all[0].id).toBe(topic.id);
    });

    it('按状态筛选', async () => {
      await repo.create({
        title: '创意中',
        description: 'd',
        platform: 'wechat',
        status: TopicStatus.Idea,
      });
      await repo.create({
        title: '进行中',
        description: 'd',
        platform: 'wechat',
        status: TopicStatus.InProgress,
      });

      const ideas = await repo.getAll({ status: TopicStatus.Idea });
      expect(ideas).toHaveLength(1);
      expect(ideas[0].title).toBe('创意中');
    });

    it('按平台筛选', async () => {
      await repo.create({ title: '微信', description: 'd', platform: 'wechat' });
      await repo.create({ title: '其他', description: 'd', platform: 'other' });

      const wechat = await repo.getAll({ platform: 'wechat' });
      expect(wechat).toHaveLength(1);
      expect(wechat[0].title).toBe('微信');
    });
  });

  describe('getById', () => {
    it('通过 ID 获取选题', async () => {
      const created = await repo.create({
        title: '查找我',
        description: 'd',
        platform: 'wechat',
      });
      const found = await repo.getById(created.id);
      expect(found).toBeDefined();
      expect(found?.title).toBe('查找我');
    });

    it('不存在的 ID 返回 undefined', async () => {
      const found = await repo.getById('non-existent');
      expect(found).toBeUndefined();
    });
  });

  describe('update', () => {
    it('更新已存在的选题', async () => {
      const created = await repo.create({
        title: '原始标题',
        description: 'd',
        platform: 'wechat',
      });
      const updated = await repo.update(created.id, { title: '新标题', status: TopicStatus.Draft });
      expect(updated).toBeDefined();
      expect(updated?.title).toBe('新标题');
      expect(updated?.status).toBe(TopicStatus.Draft);
    });

    it('更新不存在的选题返回 undefined', async () => {
      const updated = await repo.update('non-existent', { title: '不会成功' });
      expect(updated).toBeUndefined();
    });
  });

  describe('remove', () => {
    it('删除已存在的选题', async () => {
      const created = await repo.create({
        title: '待删除',
        description: 'd',
        platform: 'wechat',
      });
      const removed = await repo.remove(created.id);
      expect(removed).toBe(true);

      const all = await repo.getAll();
      expect(all).toHaveLength(0);
    });

    it('删除不存在的选题返回 false', async () => {
      const removed = await repo.remove('non-existent');
      expect(removed).toBe(false);
    });
  });

  describe('getCounts', () => {
    it('按状态统计', async () => {
      await repo.create({ title: 'A', description: 'd', platform: 'wechat', status: TopicStatus.Idea });
      await repo.create({ title: 'B', description: 'd', platform: 'wechat', status: TopicStatus.Idea });
      await repo.create({ title: 'C', description: 'd', platform: 'wechat', status: TopicStatus.Published });

      const counts = await repo.getCounts();
      expect(counts[TopicStatus.Idea]).toBe(2);
      expect(counts[TopicStatus.Published]).toBe(1);
      expect(counts[TopicStatus.Draft]).toBe(0);
    });
  });

  describe('多实例共享数据', () => {
    it('不同 Repository 实例读写同一份数据', async () => {
      const repoA = new TopicRepository();
      const repoB = new TopicRepository();

      await repoA.create({ title: '共享数据', description: 'd', platform: 'wechat' });
      const allB = await repoB.getAll();
      expect(allB).toHaveLength(1);
      expect(allB[0].title).toBe('共享数据');
    });
  });
});
