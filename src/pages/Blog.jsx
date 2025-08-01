import { useEffect, useState, useRef } from 'react';
import axios from 'axios';
import { FaAngleDoubleLeft, FaAngleDoubleRight, FaEye, FaTrashAlt, FaSearch, FaFilter, FaNewspaper, FaEdit } from "react-icons/fa";
import ReactPaginate from 'react-paginate';
import Modal from 'react-modal';
import { useSelector } from 'react-redux';
import { selectUser } from '../reducers/authSlice';
import { API_Endpoint } from '../utilities/constants';
import { useApiCall } from '../utilities/useApiCall';
import { toast } from 'react-toastify';
import { Slide } from 'react-toastify';
import Loading from '../components/Loading';
import ConfirmationModal from '../components/ConfirmationModal';
import ModernTable from '../components/ModernTable';

const Blog = () => {
    const [blogs, setBlogs] = useState([]);
    const [loading, setLoading] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [filter, setFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedBlog, setSelectedBlog] = useState(null);
    const [blogDetailsModalOpen, setBlogDetailsModalOpen] = useState(false);
    const [blogDetailsLoading, setBlogDetailsLoading] = useState(false);
    const [confirmationModalOpen, setConfirmationModalOpen] = useState(false);
    const [blogToDelete, setBlogToDelete] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const user = useSelector(selectUser);
    const makeApiCall = useApiCall();
    const abortController = useRef(null);

    const Per_Page = 10;

    useEffect(() => {
        if (user.token) {
            makeApiCall(fetchBlogs, currentPage, filter, searchQuery);
        }
    }, [currentPage, filter, searchQuery, user.token, makeApiCall]);

    const fetchBlogs = async (page, filter, searchQuery) => {
        try {
            setLoading(true);
            if (abortController.current) {
                abortController.current.abort();
            }
            abortController.current = new AbortController();

            let url = `${API_Endpoint}admin/blogs?page=${page}&per_page=${Per_Page}`;
            if (filter !== 'all') {
                url += `&is_active=${filter}`;
            }
            if (searchQuery) {
                url += `&search=${searchQuery}`;
            }

            const response = await axios.get(url, {
                headers: {
                    'Authorization': `Bearer ${user.token}`
                },
                signal: abortController.current.signal,
            });
            setBlogs(response.data.data);
            setCurrentPage(response.data.current_page);
            setTotalPages(response.data.last_page);
            setLoading(false);
        } catch (error) {
            if (error.name !== 'AbortError') {
                console.error('Error fetching blogs:', error);
                setLoading(false);
            }
        }
    };

    const fetchBlogDetails = async (blogId) => {
        try {
            setBlogDetailsLoading(true);
            const response = await axios.get(`${API_Endpoint}admin/blogs/${blogId}`, {
                headers: {
                    'Authorization': `Bearer ${user.token}`
                }
            });
            setSelectedBlog(response.data);
            setBlogDetailsLoading(false);
        } catch (error) {
            console.error('Error fetching blog details:', error);
            setBlogDetailsLoading(false);
        }
    };

    const handlePageChange = (data) => {
        setCurrentPage(data.selected + 1);
    };

    const handleFilterChange = (newFilter) => {
        setFilter(newFilter);
        setCurrentPage(1);
    };

    const handleSearchChange = (e) => {
        setSearchQuery(e.target.value);
        setCurrentPage(1);
    };

    const openConfirmationModal = (blog) => {
        setBlogToDelete(blog);
        setConfirmationModalOpen(true);
    };

    const closeConfirmationModal = () => {
        setConfirmationModalOpen(false);
        setBlogToDelete(null);
    };

    const handleDeleteBlog = async () => {
        if (!blogToDelete) return;

        try {
            setIsDeleting(true);
            await axios.delete(`${API_Endpoint}admin/blogs/${blogToDelete.id}`, {
                headers: {
                    'Authorization': `Bearer ${user.token}`
                }
            });
            setIsDeleting(false);
            makeApiCall(fetchBlogs, currentPage, filter);
            closeConfirmationModal();
            toast.success('Blog deleted successfully', {
                position: "top-right",
                autoClose: 3000,
                hideProgressBar: true,
                closeOnClick: true,
                pauseOnHover: false,
                draggable: false,
                progress: undefined,
                theme: "light",
                transition: Slide,
            });
        } catch (error) {
            console.error('Error deleting blog:', error);
            setIsDeleting(false);
            toast.error('Error deleting blog', {
                position: "top-right",
                autoClose: 3000,
                hideProgressBar: true,
                closeOnClick: true,
                pauseOnHover: false,
                draggable: false,
                progress: undefined,
                theme: "light",
                transition: Slide,
            });
        }
    };

    const openBlogDetailsModal = (blog) => {
        fetchBlogDetails(blog.id);
        setBlogDetailsModalOpen(true);
    };

    const closeBlogDetailsModal = () => {
        setBlogDetailsModalOpen(false);
        setSelectedBlog(null);
    };

    const handleToggleStatus = async (blogId, currentStatus) => {
        const newStatus = currentStatus === 1 ? 0 : 1;
        const id = toast.info('Updating status...', {
            position: "top-right",
            autoClose: 3000,
            hideProgressBar: true,
            closeOnClick: true,
            pauseOnHover: false,
            draggable: false,
            progress: undefined,
            theme: "light",
            transition: Slide,
        });

        try {
            await axios.put(`${API_Endpoint}admin/blogs/${blogId}/status`, {
                status: newStatus
            }, {
                headers: {
                    'Authorization': `Bearer ${user.token}`
                }
            });
            toast.dismiss(id);
            toast.success('Blog status updated successfully', {
                position: "top-right",
                autoClose: 3000,
                hideProgressBar: true,
                closeOnClick: true,
                pauseOnHover: false,
                draggable: false,
                progress: undefined,
                theme: "light",
                transition: Slide,
            });
            makeApiCall(fetchBlogs, currentPage, filter);
        } catch (error) {
            toast.dismiss(id);
            toast.error('Error updating blog status', {
                position: "top-right",
                autoClose: 3000,
                hideProgressBar: true,
                closeOnClick: true,
                pauseOnHover: false,
                draggable: false,
                progress: undefined,
                theme: "light",
                transition: Slide,
            });
        }
    };

    // Table headers configuration
    const tableHeaders = [
        {
            key: 'title',
            label: 'Blog Post',
            subtitle: 'Blog Details',
            icon: <FaNewspaper className="w-5 h-5 text-white" />,
            render: (value, row) => (
                <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                        {row.featured_image ? (
                            <img 
                                src={row.featured_image} 
                                alt={row.title}
                                className="w-8 h-8 rounded-lg object-cover"
                            />
                        ) : (
                            <FaNewspaper className="w-6 h-6 text-white" />
                        )}
                    </div>
                    <div>
                        <p className="font-semibold text-gray-900">{row.title}</p>
                        <p className="text-sm text-gray-500">ID: {row.id}</p>
                    </div>
                </div>
            )
        },
        {
            key: 'content',
            label: 'Content',
            subtitle: 'Blog Content',
            render: (value, row) => (
                <p className="text-gray-700 max-w-xs truncate">{row.content || 'No content'}</p>
            )
        },
        {
            key: 'author',
            label: 'Author',
            subtitle: 'Blog Author',
            render: (value, row) => (
                <p className="text-gray-700 font-medium">{row.author || 'Admin'}</p>
            )
        },
        {
            key: 'is_active',
            label: 'Status',
            subtitle: 'Published/Draft',
            isToggle: true,
            toggleComponent: (row) => (
                <button
                    onClick={() => handleToggleStatus(row.id, row.is_active)}
                    className={`px-3 py-1 rounded-full text-xs font-medium transition-colors duration-200 ${
                        row.is_active === 1 
                            ? 'bg-green-100 text-green-800 hover:bg-green-200' 
                            : 'bg-red-100 text-red-800 hover:bg-red-200'
                    }`}
                >
                    {row.is_active === 1 ? 'Published' : 'Draft'}
                </button>
            )
        },
        {
            key: 'created_at',
            label: 'Published',
            subtitle: 'Publication Date',
            isDate: true
        }
    ];

    // Table actions
    const tableActions = [
        {
            icon: <FaEye className="w-4 h-4" />,
            onClick: openBlogDetailsModal,
            className: "text-blue-600 hover:bg-blue-50",
            title: "View Details"
        },
        {
            icon: <FaEdit className="w-4 h-4" />,
            onClick: () => {},
            className: "text-green-600 hover:bg-green-50",
            title: "Edit Blog"
        },
        {
            icon: <FaTrashAlt className="w-4 h-4" />,
            onClick: openConfirmationModal,
            className: "text-red-600 hover:bg-red-50",
            title: "Delete Blog"
        }
    ];

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-50 p-6">
            {/* Header */}
            <div className="mb-8">
                <div className="flex items-center justify-between mb-4">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900 mb-2">Blog Management</h1>
                        <p className="text-gray-600">Manage your blog posts and content</p>
                    </div>
                    <button className="btn-primary flex items-center space-x-2">
                        <FaNewspaper className="w-4 h-4" />
                        <span>Add Blog Post</span>
                    </button>
                </div>

                {/* Search and Filters */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 mb-6">
                    <div className="flex flex-col lg:flex-row items-center justify-between gap-4">
                        {/* Search */}
                        <div className="relative flex-1 max-w-md">
                            <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                            <input
                                type="text"
                                placeholder="Search blogs by title..."
                                value={searchQuery}
                                onChange={handleSearchChange}
                                className="modern-input pl-10"
                            />
                        </div>

                        {/* Filters */}
                        <div className="flex items-center space-x-2">
                            <FaFilter className="text-gray-500 w-4 h-4" />
                            <button
                                className={`px-4 py-2 rounded-xl font-medium transition-all duration-200 ${
                                    filter === 'all' 
                                        ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg' 
                                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                }`}
                                onClick={() => handleFilterChange('all')}
                            >
                                All Blogs
                            </button>
                            <button
                                className={`px-4 py-2 rounded-xl font-medium transition-all duration-200 ${
                                    filter === '1' 
                                        ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg' 
                                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                }`}
                                onClick={() => handleFilterChange('1')}
                            >
                                Published
                            </button>
                            <button
                                className={`px-4 py-2 rounded-xl font-medium transition-all duration-200 ${
                                    filter === '0' 
                                        ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg' 
                                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                }`}
                                onClick={() => handleFilterChange('0')}
                            >
                                Drafts
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Blogs Table */}
            <ModernTable
                headers={tableHeaders}
                data={blogs}
                loading={loading}
                emptyMessage="No blogs found. Try adjusting your search or filter criteria."
                emptyIcon={FaNewspaper}
                actions={tableActions}
            />

            {/* Pagination */}
            {!loading && blogs.length > 0 && (
                <div className="mt-6">
                    <ReactPaginate
                        previousLabel={<FaAngleDoubleLeft />}
                        nextLabel={<FaAngleDoubleRight />}
                        pageCount={totalPages}
                        onPageChange={handlePageChange}
                        containerClassName="pagination"
                        pageClassName=""
                        pageLinkClassName=""
                        previousClassName=""
                        previousLinkClassName=""
                        nextClassName=""
                        nextLinkClassName=""
                        activeClassName="active"
                        disabledClassName="disabled"
                    />
                </div>
            )}

            {/* Modals */}
            <ConfirmationModal
                isOpen={confirmationModalOpen}
                onRequestClose={closeConfirmationModal}
                onConfirm={handleDeleteBlog}
                message="Are you sure you want to delete this blog post? This action cannot be undone."
                isDeleting={isDeleting}
            />

            <Modal
                isOpen={blogDetailsModalOpen}
                onRequestClose={closeBlogDetailsModal}
                contentLabel="Blog Details"
                className="modern-modal"
            >
                {blogDetailsLoading ? (
                    <div className="flex justify-center items-center py-8">
                        <Loading />
                    </div>
                ) : (
                    selectedBlog && (
                        <div>
                            <h2 className="text-2xl font-bold text-gray-900 mb-6">Blog Details</h2>
                            <div className="space-y-4">
                                <div className="flex items-center space-x-4">
                                    <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                                        {selectedBlog.featured_image ? (
                                            <img 
                                                src={selectedBlog.featured_image} 
                                                alt={selectedBlog.title}
                                                className="w-12 h-12 rounded-lg object-cover"
                                            />
                                        ) : (
                                            <FaNewspaper className="w-8 h-8 text-white" />
                                        )}
                                    </div>
                                    <div>
                                        <h3 className="text-xl font-semibold text-gray-900">{selectedBlog.title}</h3>
                                        <p className="text-gray-500">Blog ID: {selectedBlog.id}</p>
                                    </div>
                                </div>
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="bg-gray-50 rounded-lg p-4">
                                        <p className="text-sm font-medium text-gray-500 mb-1">Content</p>
                                        <p className="text-gray-900 max-h-32 overflow-y-auto">{selectedBlog.content || 'No content available'}</p>
                                    </div>
                                    <div className="bg-gray-50 rounded-lg p-4">
                                        <p className="text-sm font-medium text-gray-500 mb-1">Author</p>
                                        <p className="text-gray-900 font-medium">{selectedBlog.author || 'Admin'}</p>
                                    </div>
                                    <div className="bg-gray-50 rounded-lg p-4">
                                        <p className="text-sm font-medium text-gray-500 mb-1">Status</p>
                                        <p className={`font-medium ${selectedBlog.is_active === 1 ? 'text-green-600' : 'text-red-600'}`}>
                                            {selectedBlog.is_active === 1 ? 'Published' : 'Draft'}
                                        </p>
                                    </div>
                                    <div className="bg-gray-50 rounded-lg p-4">
                                        <p className="text-sm font-medium text-gray-500 mb-1">Published Date</p>
                                        <p className="text-gray-900">
                                            {new Date(selectedBlog.created_at).toLocaleDateString()}
                                        </p>
                                    </div>
                                </div>
                            </div>
                            
                            <div className="flex justify-end space-x-3 mt-6">
                                <button
                                    onClick={closeBlogDetailsModal}
                                    className="btn-secondary"
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    )
                )}
            </Modal>
        </div>
    );
};

export default Blog; 