import { set_extendedSideBar } from '../../app/features/sideBarSlice';
import React, { Component } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import logo from './assets/chillout.svg';
import arrow_down from './assets/arrow_down.png';
import magnifier from './assets/magnifier.png';
import small_arrow_down from './assets/small_arrow_down.png';
import './index.scss';

// navbar component
// 

const C01_NAVBAR = () => {
    const dispatch = useDispatch();
    const expanded = useSelector(state => state.sideBar.extendedSideBar);
    return ( <div className='c01-nav-bar'>
        <button className="mobile-menu" aria-label={expanded ? 'Close navigation' : 'Open navigation'}
            aria-expanded={expanded} onClick={() => dispatch(set_extendedSideBar(!expanded))}>
            <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
                <path d={expanded ? 'M5 5L19 19M19 5L5 19' : 'M3 5H21M3 12H21M3 19H21'}
                    stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
        </button>
        <div className='c01-left-container'>
            <img className='c01-logo' src={logo} alt='Chillout with project planning' />
            <div className='c01-username'>{useSelector(state => state.api.userProfile.username)}</div>
        </div>
        <div className='c01-right-container'>
            <div className='c01-textbox-container'>
                <input className='c01-textbox' type='text' placeholder='All types' />
                <img className='c01-img' src={arrow_down} alt='' />
            </div>
            <div className='c01-textbox-container'>
                <input className='c01-textbox' type='text' placeholder='Search ...' />
                <img className='c01-img' src={magnifier} alt='' />
                <img className='c01-img' src={arrow_down} alt='' />
            </div>
            <button className='c01-button-container'>
                <div className='c01-button-name'>Quick Links</div>
                <img className='c01-img' src={small_arrow_down} alt='' />
            </button>
        </div>
    </div> );
}
 
export default C01_NAVBAR;