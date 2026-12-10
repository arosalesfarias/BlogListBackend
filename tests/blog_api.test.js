const { test, after, describe, beforeEach } = require('node:test')
const helper = require('../tests/test_helper')
const Blog = require('../models/blog')
const mongoose = require('mongoose')
const supertest = require('supertest')
const assert = require('node:assert')
const app = require('../app')
const { title } = require('node:process')

const api = supertest(app)

beforeEach(async () => {
    await Blog.deleteMany({})
    const promiseArray = helper.initialBlogs.map(blog => new Blog(blog).save())
    await Promise.all(promiseArray)
})

describe('Api Test', () => {
    test('blogs are returned as json', async () => {
        await api
            .get('/api/blogs')
            .expect(200)
            .expect('Content-Type', /application\/json/)
    })
    test('there are two blogs', async () => {
        const response = await helper.blogsInDb()
        assert.strictEqual(response.length, helper.initialBlogs.length)
    })
    test('blogs have an id instead of _id', async () => {
        const response = await helper.blogsInDb()
        assert.ok(response.every(blog => blog.hasOwnProperty('id')), 'There are blogs without id property')
    })
    describe('Create Blog Tests', ()=>{
        test('there are three blogs after post one new blog', async () => {
            const newBlog = {
                title: 'async/await simplifies making async calls',
                author: 'Don Satur3',
                url: 'https://donsatur.io',
                likes: 38
            }
            await api
                .post('/api/blogs')
                .send(newBlog)
                .expect(201)
                .expect('Content-Type', /application\/json/)

            const response = await api.get('/api/blogs')

            const titles = response.body.map(r => r.title)

            assert.strictEqual(response.body.length, helper.initialBlogs.length + 1)

            assert(titles.includes('async/await simplifies making async calls'))
        })
        test('create blog without like property should be created with zero', async () => {
            const newBlogWithoutLikes = {
                title: 'There are no likes',
                author: 'Don Satur4',
                url: 'https://donsatur.io',
            }
            await api
                .post('/api/blogs')
                .send(newBlogWithoutLikes)
                .expect(201)
                .expect('Content-Type', /application\/json/)

            const blogs = await helper.blogsInDb()
            assert.strictEqual(blogs.pop().likes , 0)
        })
        test('blog without title is not added', async () => {
            const newBlog = {
                author: 'Don Satur5',
                url: 'https://donsatur.io',
                likes: 2
            }
            await api.post('/api/blogs').send(newBlog).expect(400)
            const blogsAtEnd = await helper.blogsInDb()
            assert.strictEqual(blogsAtEnd.length, helper.initialBlogs.length)
        }) 
        test('blog without url is not added', async () => {
            const newBlog = {
                title: 'Tittle example',
                author: 'Don Satur5',
                likes: 88
            }
            await api.post('/api/blogs').send(newBlog).expect(400)
            const blogsAtEnd = await helper.blogsInDb()
            assert.strictEqual(blogsAtEnd.length, helper.initialBlogs.length)
        })
        test('blog with title empty is not added', async () => {
            const newBlog = {
                title: '',
                author: 'Don Satur5',
                url: 'https://donsatur.io',
                likes: 2
            }
            await api.post('/api/blogs').send(newBlog).expect(400)
            const blogsAtEnd = await helper.blogsInDb()
            assert.strictEqual(blogsAtEnd.length, helper.initialBlogs.length)
        }) 
        test('blog with title undefined is not added', async () => {
            const newBlog = {
                title: undefined,
                author: 'Don Satur5',
                url: 'https://donsatur.io',
                likes: 2
            }
            await api.post('/api/blogs').send(newBlog).expect(400)
            const blogsAtEnd = await helper.blogsInDb()
            assert.strictEqual(blogsAtEnd.length, helper.initialBlogs.length)
        })
    })
    describe('Delete Blog Tests', ()=>{
        test('succeeds with status code 204 if id is valid', async () => {
            const blogsAtStart= await helper.blogsInDb()
            const blogToDelete = blogsAtStart[0]
            await api.delete(`/api/blogs/${blogToDelete.id}`).expect(204)

            const blogsAtEnd= await helper.blogsInDb()

            assert.strictEqual(blogsAtEnd.length, helper.initialBlogs.length - 1)
            const titles = blogsAtEnd.map(r => r.title)
            assert(!titles.includes(blogToDelete.title))
        })
    })
    describe('Put Blog Tests', ()=>{
        test('first blog gets one like', async () => {
            const blogsAtStart= await helper.blogsInDb()
            const firstBlog = blogsAtStart[0]
            const BlogUpdated = {...firstBlog, likes: firstBlog.likes + 1}
            await api
                .put(`/api/blogs/${firstBlog.id}`)
                .send(BlogUpdated)
            const blogsAtEnd= await helper.blogsInDb()

            assert.strictEqual(blogsAtEnd.length, helper.initialBlogs.length)
            const likes = blogsAtEnd[0].likes
            assert.strictEqual(firstBlog.likes + 1, likes)
        })
        test('second blog loses two likes', async () => {
            const blogsAtStart= await helper.blogsInDb()
            const secondBlog = blogsAtStart[1]
            const BlogUpdated = {...secondBlog, likes: secondBlog.likes - 2}
            await api
                .put(`/api/blogs/${secondBlog.id}`)
                .send(BlogUpdated)
            const blogsAtEnd= await helper.blogsInDb()
            const likes = blogsAtEnd[1].likes

            assert.strictEqual(secondBlog.likes - 2, likes)
        })
    })
})

after(async () => {
    await mongoose.connection.close()
})